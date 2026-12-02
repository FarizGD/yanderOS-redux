<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class DesktopController extends Controller
{
    public function __invoke(Request $request)
    {
        return view('desktop', [
            'csrf' => csrf_token(),
        ]);
    }
}
