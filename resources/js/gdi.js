/* yanderOS 10 - sandboxed GDI drawing surface.
 *
 * This is a visual compatibility layer, not real Windows GDI. All drawing is
 * confined to one transparent canvas above the simulated desktop. Handles are
 * opaque integers so scripts can use the familiar CreatePen/SelectObject style
 * without touching the DOM.
 */

export const GDI_CONSTANTS = {
    SRCCOPY: 0x00CC0020,
    NOTSRCCOPY: 0x00330008,
    BLACKNESS: 0x00000042,
    WHITENESS: 0x00FF0062,
    PATCOPY: 0x00F00021,
    DT_LEFT: 0x0000,
    DT_CENTER: 0x0001,
    DT_RIGHT: 0x0002,
    DT_VCENTER: 0x0004,
    DT_BOTTOM: 0x0008,
    DT_WORDBREAK: 0x0010,
    DT_SINGLELINE: 0x0020,
    HORZRES: 8,
    VERTRES: 10,
    BITSPIXEL: 12,
};

const SCREEN_DC = 0x4d000001;
let nextHandle = 0x4d000010;

export function RGB(red, green, blue) {
    return ((Number(blue) & 255) << 16) | ((Number(green) & 255) << 8) | (Number(red) & 255);
}

export function RGBA(red, green, blue, alpha = 255) {
    return `rgba(${Number(red) & 255}, ${Number(green) & 255}, ${Number(blue) & 255}, ${(Number(alpha) & 255) / 255})`;
}

function colorToCss(value, fallback = '#000000') {
    if (typeof value === 'number' && Number.isFinite(value)) {
        const red = value & 255;
        const green = (value >> 8) & 255;
        const blue = (value >> 16) & 255;
        return `rgb(${red}, ${green}, ${blue})`;
    }
    if (typeof value === 'string' && value.trim()) return value;
    if (value && typeof value === 'object') {
        if (typeof value.css === 'string') return value.css;
        if (value.color != null) return colorToCss(value.color, fallback);
    }
    return fallback;
}

function normalizeRect(rect) {
    if (!rect) return { left: 0, top: 0, right: 0, bottom: 0 };
    if (Array.isArray(rect)) {
        return { left: Number(rect[0]) || 0, top: Number(rect[1]) || 0, right: Number(rect[2]) || 0, bottom: Number(rect[3]) || 0 };
    }
    let left = Number(rect.left ?? rect.x) || 0;
    let top = Number(rect.top ?? rect.y) || 0;
    let right = Number(rect.right);
    let bottom = Number(rect.bottom);
    if (!Number.isFinite(right)) right = left + (Number(rect.width ?? rect.w) || 0);
    if (!Number.isFinite(bottom)) bottom = top + (Number(rect.height ?? rect.h) || 0);
    return { left, top, right, bottom };
}

function normalizePoints(points) {
    if (!Array.isArray(points)) return [];
    return points.map(point => {
        if (Array.isArray(point)) return { x: Number(point[0]) || 0, y: Number(point[1]) || 0 };
        if (point && typeof point === 'object') return { x: Number(point.x) || 0, y: Number(point.y) || 0 };
        return { x: 0, y: 0 };
    });
}

function defaultProps() {
    return {
        textColor: '#000000',
        bkColor: '#ffffff',
        bkMode: 2,
        pen: { css: '#000000', width: 1 },
        brush: { css: '#000000' },
        font: { size: 16, weight: '400', italic: false, face: '"Segoe UI", system-ui, sans-serif' },
        cursor: { x: 0, y: 0 },
    };
}

export function createGdiEngine({ host = document.body } = {}) {
    const canvas = document.createElement('canvas');
    canvas.id = 'gdi-surface';
    canvas.className = 'gdi-surface';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    const screen = {
        id: SCREEN_DC,
        canvas,
        ctx: null,
        own: false,
        props: defaultProps(),
    };
    const dcs = new Map([[SCREEN_DC, screen]]);
    const objects = new Map();
    const timers = new Set();
    let trailHandler = null;
    let glitchTimer = null;
    let disposed = false;

    const getCtx = dc => {
        if (!dc) return null;
        if (dc.ctx) return dc.ctx;
        try { dc.ctx = dc.canvas.getContext('2d'); } catch { dc.ctx = null; }
        return dc.ctx;
    };

    const screenWidth = () => Math.max(1, Math.floor(globalThis.innerWidth || 1280));
    const screenHeight = () => Math.max(1, Math.floor(globalThis.innerHeight || 720));

    function resize() {
        const ratio = Math.min(globalThis.devicePixelRatio || 1, 1.5);
        const width = screenWidth();
        const height = screenHeight();
        canvas.width = Math.max(1, Math.floor(width * ratio));
        canvas.height = Math.max(1, Math.floor(height * ratio));
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        const ctx = getCtx(screen);
        if (ctx) {
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
        }
    }
    resize();
    const onResize = () => resize();
    if (typeof globalThis.addEventListener === 'function') globalThis.addEventListener('resize', onResize);

    function dcByHandle(handle) {
        return dcs.get(handle) || dcs.get(SCREEN_DC);
    }

    function objectByHandle(handle) {
        return objects.get(handle) || null;
    }

    function withContext(dc, callback, fallback = undefined) {
        const ctx = getCtx(dc);
        if (!ctx) return fallback;
        try { return callback(ctx); } catch { return fallback; }
    }

    function setScreenPixel(x, y, css) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        withContext(screen, ctx => {
            ctx.fillStyle = css;
            ctx.fillRect(x, y, 1, 1);
        });
    }

    function CreatePen(style, width, color) {
        const id = nextHandle++;
        objects.set(id, { type: 'pen', css: colorToCss(color), width: Math.max(1, Number(width) || 1), style: Number(style) || 0 });
        return id;
    }

    function CreateSolidBrush(color) {
        const id = nextHandle++;
        objects.set(id, { type: 'brush', css: colorToCss(color) });
        return id;
    }

    function CreateFont(size, weight = 400, italic = false, face = '"Segoe UI", system-ui, sans-serif') {
        const id = nextHandle++;
        objects.set(id, { type: 'font', size: Math.max(6, Number(size) || 16), weight: String(weight || 400), italic: Boolean(italic), face: String(face || '"Segoe UI", system-ui, sans-serif') });
        return id;
    }

    function CreateCompatibleDC() {
        const surface = document.createElement('canvas');
        surface.width = canvas.width;
        surface.height = canvas.height;
        const dc = { id: nextHandle++, canvas: surface, ctx: null, own: true, props: defaultProps() };
        const ctx = getCtx(dc);
        if (ctx) {
            const ratio = Math.min(globalThis.devicePixelRatio || 1, 1.5);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
        }
        dcs.set(dc.id, dc);
        return dc.id;
    }

    function CreateCompatibleBitmap(_dc, width, height) {
        const surface = document.createElement('canvas');
        surface.width = Math.max(1, Number(width) || screenWidth());
        surface.height = Math.max(1, Number(height) || screenHeight());
        const id = nextHandle++;
        objects.set(id, { type: 'bitmap', canvas: surface, ctx: surface.getContext('2d') });
        return id;
    }

    function SelectObject(dcHandle, objectHandle) {
        const dc = dcByHandle(dcHandle);
        const object = objectByHandle(objectHandle);
        if (!dc || !object) return 0;
        if (object.type === 'pen') dc.props.pen = { css: object.css, width: object.width };
        else if (object.type === 'brush') dc.props.brush = { css: object.css };
        else if (object.type === 'font') dc.props.font = { ...object };
        else if (object.type === 'bitmap') {
            dc.canvas = object.canvas;
            dc.ctx = object.ctx;
        }
        return 1;
    }

    function DeleteObject(handle) {
        const object = objects.get(handle);
        if (!object) return 0;
        objects.delete(handle);
        return 1;
    }

    function DeleteDC(handle) {
        const dc = dcs.get(handle);
        if (!dc || dc.id === SCREEN_DC) return 0;
        dcs.delete(handle);
        return 1;
    }

    function GetDC() { return SCREEN_DC; }
    function ReleaseDC() { return 1; }

    function SetTextColor(dcHandle, color) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        dc.props.textColor = colorToCss(color);
        return 0;
    }

    function SetBkColor(dcHandle, color) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        dc.props.bkColor = colorToCss(color);
        return 0;
    }

    function SetBkMode(dcHandle, mode) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        dc.props.bkMode = Number(mode) || 1;
        return 0;
    }

    function MoveToEx(dcHandle, x, y) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        dc.props.cursor = { x: Number(x) || 0, y: Number(y) || 0 };
        return 1;
    }

    function LineTo(dcHandle, x, y) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        const start = dc.props.cursor;
        const end = { x: Number(x) || 0, y: Number(y) || 0 };
        withContext(dc, ctx => {
            ctx.beginPath();
            ctx.strokeStyle = dc.props.pen.css;
            ctx.lineWidth = dc.props.pen.width;
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();
        });
        dc.props.cursor = end;
        return 1;
    }

    function Polyline(dcHandle, points) {
        const dc = dcByHandle(dcHandle);
        const list = normalizePoints(points);
        if (!dc || list.length < 2) return 0;
        withContext(dc, ctx => {
            ctx.beginPath();
            ctx.strokeStyle = dc.props.pen.css;
            ctx.lineWidth = dc.props.pen.width;
            ctx.moveTo(list[0].x, list[0].y);
            for (let index = 1; index < list.length; index++) ctx.lineTo(list[index].x, list[index].y);
            ctx.stroke();
        });
        dc.props.cursor = list[list.length - 1];
        return 1;
    }

    function SetPixel(dcHandle, x, y, color) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        withContext(dc, ctx => {
            ctx.fillStyle = colorToCss(color, dc.props.textColor);
            ctx.fillRect(Number(x) || 0, Number(y) || 0, 1, 1);
        });
        return color || 0;
    }

    function GetPixel(dcHandle, x, y) {
        const dc = dcByHandle(dcHandle);
        return withContext(dc, ctx => {
            const data = ctx.getImageData(Math.floor(Number(x) || 0), Math.floor(Number(y) || 0), 1, 1).data;
            return RGB(data[0], data[1], data[2]);
        }, 0xffffff);
    }

    function fillAndStroke(dc, rect, drawPath) {
        const box = normalizeRect(rect);
        withContext(dc, ctx => {
            ctx.beginPath();
            drawPath(ctx, box);
            ctx.fillStyle = dc.props.brush.css;
            ctx.fill();
            if (dc.props.pen.width > 0) {
                ctx.strokeStyle = dc.props.pen.css;
                ctx.lineWidth = dc.props.pen.width;
                ctx.stroke();
            }
        });
        return 1;
    }

    function Rectangle(dcHandle, left, top, right, bottom) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        return fillAndStroke(dc, [left, top, right, bottom], (ctx, box) => ctx.rect(box.left, box.top, box.right - box.left, box.bottom - box.top));
    }

    function RoundRect(dcHandle, left, top, right, bottom, width, height) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        const box = normalizeRect([left, top, right, bottom]);
        const radius = Math.max(0, Math.min(Number(width) || 0, Number(height) || 0, (box.right - box.left) / 2, (box.bottom - box.top) / 2));
        return fillAndStroke(dc, box, ctx => {
            if (typeof ctx.roundRect === 'function') ctx.roundRect(box.left, box.top, box.right - box.left, box.bottom - box.top, radius);
            else ctx.rect(box.left, box.top, box.right - box.left, box.bottom - box.top);
        });
    }

    function Ellipse(dcHandle, left, top, right, bottom) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        const box = normalizeRect([left, top, right, bottom]);
        return fillAndStroke(dc, box, ctx => ctx.ellipse(
            (box.left + box.right) / 2,
            (box.top + box.bottom) / 2,
            Math.max(0, (box.right - box.left) / 2),
            Math.max(0, (box.bottom - box.top) / 2),
            0, 0, Math.PI * 2,
        ));
    }

    function FillRect(dcHandle, rect, brush) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        const box = normalizeRect(rect);
        const css = brush == null ? dc.props.brush.css : colorToCss(brush, dc.props.brush.css);
        withContext(dc, ctx => {
            ctx.fillStyle = css;
            ctx.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
        });
        return 1;
    }

    function FrameRect(dcHandle, rect, brush) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        const box = normalizeRect(rect);
        const css = brush == null ? dc.props.pen.css : colorToCss(brush);
        withContext(dc, ctx => {
            ctx.strokeStyle = css;
            ctx.lineWidth = 1;
            ctx.strokeRect(box.left + 0.5, box.top + 0.5, Math.max(0, box.right - box.left - 1), Math.max(0, box.bottom - box.top - 1));
        });
        return 1;
    }

    function TextOut(dcHandle, x, y, text, count) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        let value = String(text ?? '');
        if (Number.isFinite(Number(count)) && Number(count) > 0) value = value.slice(0, Number(count));
        withContext(dc, ctx => {
            const font = dc.props.font;
            ctx.font = `${font.italic ? 'italic ' : ''}${font.weight} ${font.size}px ${font.face}`;
            ctx.textBaseline = 'alphabetic';
            if (dc.props.bkMode !== 1) {
                const width = ctx.measureText(value).width;
                ctx.fillStyle = dc.props.bkColor;
                ctx.fillRect(Number(x) || 0, (Number(y) || 0) - font.size, width, font.size * 1.25);
            }
            ctx.fillStyle = dc.props.textColor;
            ctx.fillText(value, Number(x) || 0, Number(y) || 0);
        });
        return 1;
    }

    function wrapLines(ctx, text, maxWidth) {
        const lines = [];
        String(text).split(/\r?\n/).forEach(paragraph => {
            const words = paragraph.split(/\s+/);
            let line = '';
            words.forEach(word => {
                const next = line ? line + ' ' + word : word;
                if (line && ctx.measureText(next).width > maxWidth) {
                    lines.push(line);
                    line = word;
                } else {
                    line = next;
                }
            });
            lines.push(line);
        });
        return lines;
    }

    function DrawText(dcHandle, text, rect, format = 0) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        const box = normalizeRect(rect);
        const flags = Number(format) || 0;
        let height = 0;
        withContext(dc, ctx => {
            const font = dc.props.font;
            ctx.font = `${font.italic ? 'italic ' : ''}${font.weight} ${font.size}px ${font.face}`;
            ctx.textBaseline = 'top';
            const maxWidth = Math.max(1, box.right - box.left);
            const lines = (flags & GDI_CONSTANTS.DT_SINGLELINE) ? String(text).split(/\r?\n/) : wrapLines(ctx, text, maxWidth);
            const lineHeight = font.size * 1.28;
            height = lines.length * lineHeight;
            let startY = box.top;
            if (flags & GDI_CONSTANTS.DT_VCENTER) startY = (box.top + box.bottom - height) / 2;
            else if (flags & GDI_CONSTANTS.DT_BOTTOM) startY = box.bottom - height;
            ctx.fillStyle = dc.props.textColor;
            lines.forEach((line, index) => {
                let x = box.left;
                const width = ctx.measureText(line).width;
                if (flags & GDI_CONSTANTS.DT_CENTER) x = box.left + (maxWidth - width) / 2;
                else if (flags & GDI_CONSTANTS.DT_RIGHT) x = box.right - width;
                ctx.fillText(line, x, startY + index * lineHeight);
            });
        });
        return height;
    }

    function PatBlt(dcHandle, x, y, width, height, rop) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        withContext(dc, ctx => {
            ctx.fillStyle = Number(rop) === GDI_CONSTANTS.WHITENESS ? '#ffffff'
                : Number(rop) === GDI_CONSTANTS.BLACKNESS ? '#000000'
                    : dc.props.brush.css;
            ctx.fillRect(Number(x) || 0, Number(y) || 0, Number(width) || 0, Number(height) || 0);
        });
        return 1;
    }

    function BitBlt(destHandle, x, y, width, height, sourceHandle, sourceX, sourceY, rop) {
        const dest = dcByHandle(destHandle);
        const source = dcByHandle(sourceHandle);
        if (!dest || !source) return 0;
        return withContext(dest, ctx => {
            const dx = Number(x) || 0;
            const dy = Number(y) || 0;
            const dw = Number(width) || 0;
            const dh = Number(height) || 0;
            if (Number(rop) === GDI_CONSTANTS.BLACKNESS) {
                ctx.fillStyle = '#000';
                ctx.fillRect(dx, dy, dw, dh);
                return 1;
            }
            if (Number(rop) === GDI_CONSTANTS.WHITENESS) {
                ctx.fillStyle = '#fff';
                ctx.fillRect(dx, dy, dw, dh);
                return 1;
            }
            if (Number(rop) === GDI_CONSTANTS.PATCOPY) {
                ctx.fillStyle = dest.props.brush.css;
                ctx.fillRect(dx, dy, dw, dh);
                return 1;
            }
            const previous = ctx.filter;
            if (Number(rop) === GDI_CONSTANTS.NOTSRCCOPY) ctx.filter = 'invert(1)';
            ctx.drawImage(source.canvas, Number(sourceX) || 0, Number(sourceY) || 0, dw, dh, dx, dy, dw, dh);
            ctx.filter = previous;
            return 1;
        }, 0);
    }

    function StretchBlt(destHandle, x, y, width, height, sourceHandle, sourceX, sourceY, sourceWidth, sourceHeight, rop) {
        const dest = dcByHandle(destHandle);
        const source = dcByHandle(sourceHandle);
        if (!dest || !source) return 0;
        return withContext(dest, ctx => {
            const previous = ctx.filter;
            if (Number(rop) === GDI_CONSTANTS.NOTSRCCOPY) ctx.filter = 'invert(1)';
            ctx.drawImage(
                source.canvas,
                Number(sourceX) || 0, Number(sourceY) || 0, Number(sourceWidth) || 1, Number(sourceHeight) || 1,
                Number(x) || 0, Number(y) || 0, Number(width) || 1, Number(height) || 1,
            );
            ctx.filter = previous;
            return 1;
        }, 0);
    }

    function GetDeviceCaps(dcHandle, index) {
        if (Number(index) === GDI_CONSTANTS.HORZRES) return screenWidth();
        if (Number(index) === GDI_CONSTANTS.VERTRES) return screenHeight();
        if (Number(index) === GDI_CONSTANTS.BITSPIXEL) return 32;
        return 0;
    }

    function Clear(color = 'rgba(0,0,0,0)') {
        const ctx = getCtx(screen);
        if (!ctx) return 0;
        ctx.save();
        ctx.setTransform(canvas.width / screenWidth(), 0, 0, canvas.height / screenHeight(), 0, 0);
        ctx.clearRect(0, 0, screenWidth(), screenHeight());
        if (color && color !== 'transparent' && color !== 'rgba(0,0,0,0)') {
            ctx.fillStyle = colorToCss(color);
            ctx.fillRect(0, 0, screenWidth(), screenHeight());
        }
        ctx.restore();
        return 1;
    }

    function ClearDC(dcHandle) {
        const dc = dcByHandle(dcHandle);
        if (!dc) return 0;
        withContext(dc, ctx => ctx.clearRect(0, 0, dc.canvas.width, dc.canvas.height));
        return 1;
    }

    function stopTrail() {
        if (trailHandler && typeof globalThis.removeEventListener === 'function') globalThis.removeEventListener('pointermove', trailHandler);
        trailHandler = null;
    }

    function StartCursorTrail(options = {}) {
        if (typeof options === 'number') options = { size: options };
        stopTrail();
        const palette = Array.isArray(options.colors) && options.colors.length
            ? options.colors.map(color => colorToCss(color))
            : ['#ff2d55', '#00e5ff', '#ffe600', '#a855f7', '#22c55e'];
        const size = Math.max(2, Number(options.size) || 18);
        let index = 0;
        trailHandler = event => {
            const color = palette[index++ % palette.length];
            withContext(screen, ctx => {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = 0.55;
                const gradient = ctx.createRadialGradient(event.clientX, event.clientY, 0, event.clientX, event.clientY, size);
                gradient.addColorStop(0, color);
                gradient.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(event.clientX, event.clientY, size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        };
        if (typeof globalThis.addEventListener === 'function') globalThis.addEventListener('pointermove', trailHandler);
        return 1;
    }

    function StopCursorTrail() {
        stopTrail();
        return 1;
    }

    function StopGlitch() {
        if (glitchTimer) {
            clearInterval(glitchTimer);
            timers.delete(glitchTimer);
            glitchTimer = null;
        }
        return 1;
    }

    function StartGlitch(options = {}, durationArg) {
        if (typeof options === 'number') options = { intensity: options, duration: durationArg };
        StopGlitch();
        const intensity = Math.min(0.9, Math.max(0.02, Number(options.intensity) || 0.16));
        const duration = Math.max(0, Number(options.duration) || 0);
        const run = () => {
            withContext(screen, ctx => {
                const width = screenWidth();
                const height = screenHeight();
                const count = Math.max(1, Math.round(height * intensity / 12));
                for (let index = 0; index < count; index++) {
                    const y = Math.random() * height;
                    const h = 2 + Math.random() * 22;
                    const x = Math.random() * width * 0.3;
                    const w = width * (0.25 + Math.random() * 0.75);
                    ctx.fillStyle = Math.random() > 0.5
                        ? `hsla(${Math.random() * 360}, 100%, 50%, ${0.12 + Math.random() * 0.35})`
                        : `rgba(255,255,255,${0.05 + Math.random() * 0.18})`;
                    ctx.fillRect(x, y, w, h);
                }
            });
        };
        run();
        glitchTimer = setInterval(run, 70);
        timers.add(glitchTimer);
        if (duration > 0) {
            const stopTimer = setTimeout(() => { StopGlitch(); timers.delete(stopTimer); }, Math.min(duration, 120000));
            timers.add(stopTimer);
        }
        return 1;
    }

    function StopAllEffects() {
        stopTrail();
        StopGlitch();
        return 1;
    }

    function destroy() {
        disposed = true;
        StopAllEffects();
        timers.forEach(timer => { clearInterval(timer); clearTimeout(timer); });
        timers.clear();
        if (typeof globalThis.removeEventListener === 'function') globalThis.removeEventListener('resize', onResize);
        canvas.remove();
    }

    const api = {
        RGB,
        RGBA,
        GetDC,
        ReleaseDC,
        CreateCompatibleDC,
        CreateCompatibleBitmap,
        CreatePen,
        CreateSolidBrush,
        CreateFont,
        SelectObject,
        DeleteObject,
        DeleteDC,
        SetTextColor,
        SetBkColor,
        SetBkMode,
        MoveToEx,
        LineTo,
        Polyline,
        SetPixel,
        GetPixel,
        Rectangle,
        RoundRect,
        Ellipse,
        FillRect,
        FrameRect,
        TextOut,
        DrawText,
        PatBlt,
        BitBlt,
        StretchBlt,
        GetDeviceCaps,
        Clear,
        ClearDC,
        StartCursorTrail,
        StopCursorTrail,
        StartGlitch,
        StopGlitch,
        StopAllEffects,
        InvalidateRect: () => 1,
        get disposed() { return disposed; },
        destroy,
        getCanvas: () => canvas,
    };
    return api;
}
