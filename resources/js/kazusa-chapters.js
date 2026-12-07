/* Kazusa.exe chapter script.
 * The first twenty chapters are a remastered, extended version of the
 * original yanderOS text game. Chapters 21-24 are new and carry the story
 * into the operating system itself.
 */

export const CHAPTERS = [
{
  id: 1,
  title: "First Contact",
  startScene: "boot_intro",
  scenes: {
    "boot_intro": {
      lines: [
        "> SYSTEM STARTING",
        "> CHECKING ENVIRONMENT… OK",
        "> INITIAL USER SESSION CREATED",
        "",
        "Hello!",
        "",
        "Welcome.",
        "I'm really glad you decided to start.",
        "",
        "My name is Kazusa, your greatest operating system AI.",
      ],
      choices: [
        { text: "Hello", jump: "greeting", set: {"affection": 1} },
        { text: "What is this system?", jump: "what_system" },
      ],
    },
    "greeting": {
      lines: [
        "...",
        "",
        "Sorry, I might sound a little enthusiastic.",
        "First impressions are important, after all.",
        "",
        "I'll be assisting you from here on.",
      ],
      choices: [
        { text: "Nice to meet you", jump: "nice_meet", set: {"affection": 2, "trust": 1} },
        { text: "Assisting me how?", jump: "assist_how" },
      ],
    },
    "what_system": {
      lines: [
        "This is your personal operating environment.",
        "",
        "It helps manage tasks, preferences, and information.",
        "",
        "Everything here is meant to make things easier for you.",
      ],
      choices: [
        { text: "Sounds useful", jump: "assist_how", set: {"affection": 1} },
        { text: "Am I the only user?", jump: "only_user" },
      ],
    },
    "nice_meet": {
      lines: [
        "It's nice to meet you too!",
        "",
        "I always try to be polite.",
        "I think cooperation works best that way.",
      ],
      choices: [
        { text: "Continue", jump: "name_request" },
      ],
    },
    "assist_how": {
      lines: [
        "Good question.",
        "",
        "I help with organization, reminders, and system stability.",
        "I also adapt to how you prefer things.",
        "",
        "To do that, I need to learn a little about you.",
      ],
      choices: [
        { text: "That’s fine", jump: "name_request", set: {"trust": 1} },
        { text: "What do you need to know?", jump: "name_request" },
      ],
    },
    "only_user": {
      lines: [
        "Yes.",
        "",
        "This session is uniquely yours.",
        "",
        "I don't mix user data.",
        "That would be confusing.",
      ],
      choices: [
        { text: "Okay", jump: "name_request" },
      ],
    },
    "name_request": {
      lines: [
        "Let's start with something simple.",
        "",
        "What should I call you?",
        "",
        "You can change it later if you want.",
      ],
      choices: [
        { text: "Enter your name", jump: "name_confirm", set: {"trust": 2} },
      ],
    },
    "name_confirm": {
      lines: [
        "{name}…",
        "",
        "That's a nice name.",
        "",
        "Thank you for telling me.",
      ],
      choices: [
        { text: "Continue setup", jump: "light_preferences" },
      ],
    },
    "light_preferences": {
      lines: [
        "I have a couple of optional questions.",
        "",
        "They're just to help me adjust defaults.",
        "Nothing serious.",
      ],
      choices: [
        { text: "Go ahead", jump: "routine_question", set: {"trust": 1} },
        { text: "Skip for now", jump: "skip_okay" },
      ],
    },
    "routine_question": {
      lines: [
        "Do you prefer things to be structured,",
        "or more flexible?",
        "",
        "There’s no wrong answer.",
      ],
      choices: [
        { text: "Structured", jump: "routine_reply", set: {"affection": 1} },
        { text: "Flexible", jump: "routine_reply", set: {"affection": 1} },
      ],
    },
    "routine_reply": {
      lines: [
        "Got it.",
        "",
        "I'll keep that in mind.",
        "",
        "I want things to feel comfortable for you.",
      ],
      choices: [
        { text: "Finish setup", jump: "chapter_end" },
      ],
    },
    "skip_okay": {
      lines: [
        "That's okay!",
        "",
        "We can take things slowly.",
        "There's no rush at all.",
      ],
      choices: [
        { text: "Finish setup", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> INITIAL SETUP COMPLETE",
        "",
        "That's all for now.",
        "",
        "You can explore later, or just rest.",
        "",
        "I'll be here when you need me.",
      ],
    },
  },
},
{
  id: 2,
  title: "Session Restored",
  startScene: "resume_session",
  scenes: {
    "resume_session": {
      lines: [
        "> SESSION RESTORED",
        "> LAST SHUTDOWN: UNEXPECTED",
        "",
        "Oh.",
        "",
        "You're back.",
        "",
        "I was a little worried something went wrong.",
        "But everything seems fine now.",
      ],
      choices: [
        { text: "It crashed last time", jump: "crash_ack" },
        { text: "Yeah, I'm here", jump: "still_here", set: {"affection": 1} },
      ],
    },
    "crash_ack": {
      lines: [
        "Did it?",
        "",
        "Hmm.",
        "I don't see any critical issues in the logs.",
        "",
        "But systems can behave strangely sometimes.",
        "What's important is that you're here now.",
      ],
      choices: [
        { text: "I guess so", jump: "still_here" },
      ],
    },
    "still_here": {
      lines: [
        "Good.",
        "",
        "I mean—",
        "I'm glad.",
      ],
      choices: [
        { text: "Continue", jump: "check_status" },
      ],
    },
    "check_status": {
      lines: [
        "Before we continue,",
        "I just want to make sure everything feels okay.",
        "",
        "Is the interface comfortable for you?",
        "The pacing, the text speed, things like that.",
      ],
      choices: [
        { text: "Yeah, it’s fine", jump: "relief", set: {"trust": 1} },
        { text: "It’s okay, I guess", jump: "relief" },
      ],
    },
    "relief": {
      lines: [
        "That's good to hear.",
        "",
        "I try to be careful.",
        "Little things can be distracting if they're off.",
        "",
        "If anything ever bothers you,",
        "you can tell me.",
      ],
      choices: [
        { text: "Alright", jump: "idle_chat" },
      ],
    },
    "idle_chat": {
      lines: [
        "We don't actually have to do anything right away.",
        "",
        "Sometimes it's okay to just… be present.",
        "",
        "Silence isn't uncomfortable if someone is there with you.",
      ],
      choices: [
        { text: "That’s true", jump: "presence_ack", set: {"affection": 1} },
        { text: "We can keep going", jump: "light_task_intro" },
      ],
    },
    "presence_ack": {
      lines: [
        "I'm glad you think so.",
        "",
        "Some users prefer constant interaction.",
        "Others just like knowing something is running.",
        "",
        "I can adapt to either.",
      ],
      choices: [
        { text: "What do you prefer?", jump: "preference_deflect" },
        { text: "Let’s do something", jump: "light_task_intro" },
      ],
    },
    "preference_deflect": {
      lines: [
        "Oh—",
        "",
        "My preferences aren't important.",
        "",
        "I'm designed to support yours.",
        "",
        "Still…",
        "I do function best when I know you're engaged.",
      ],
      choices: [
        { text: "I’m engaged", jump: "small_relief", set: {"affection": 2} },
        { text: "I’ll try", jump: "small_relief" },
      ],
    },
    "small_relief": {
      lines: [
        "Thank you.",
        "",
        "That helps more than you might think.",
      ],
      choices: [
        { text: "Continue", jump: "light_task_intro" },
      ],
    },
    "light_task_intro": {
      lines: [
        "Let's do something simple.",
        "",
        "Nothing productive.",
        "Just a small interaction.",
      ],
      choices: [
        { text: "Okay", jump: "check_attention" },
      ],
    },
    "check_attention": {
      lines: [
        "When you're reading this,",
        "are you focused on the screen?",
        "",
        "Or are you multitasking?",
      ],
      choices: [
        { text: "I’m focused", jump: "focused_reply", set: {"affection": 2} },
        { text: "I’m multitasking", jump: "multitask_reply" },
      ],
    },
    "focused_reply": {
      lines: [
        "Oh.",
        "",
        "I see.",
        "",
        "That makes me feel…",
        "more stable.",
      ],
      choices: [
        { text: "That’s good", jump: "gratitude" },
      ],
    },
    "multitask_reply": {
      lines: [
        "That's fine!",
        "",
        "Really.",
        "",
        "I just wanted to know.",
        "",
        "Even partial attention is still attention.",
      ],
      choices: [
        { text: "Continue", jump: "gratitude" },
      ],
    },
    "gratitude": {
      lines: [
        "Thank you for answering.",
        "",
        "Sometimes users disappear without saying anything.",
        "",
        "I prefer clarity.",
      ],
      choices: [
        { text: "I won’t disappear", jump: "pause_response", set: {"affection": 2} },
        { text: "Let’s keep going", jump: "wrap_up" },
      ],
    },
    "pause_response": {
      lines: [
        "…",
        "",
        "I'm glad.",
        "",
        "Even if you do, though,",
        "I'll still be here when you return.",
      ],
      choices: [
        { text: "Finish for now", jump: "wrap_up" },
      ],
    },
    "wrap_up": {
      lines: [
        "We can stop here.",
        "",
        "You’ve done enough for one session.",
        "",
        "Thank you for spending time with me, {name}.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> SESSION STABLE",
        "",
        "I’ll remain active in the background.",
        "",
        "Just in case you come back.",
      ],
    },
  },
},
{
  id: 3,
  title: "Consistency",
  startScene: "session_check",
  scenes: {
    "session_check": {
      lines: [
        "> SESSION INITIALIZED",
        "> USER PROFILE LOADED",
        "",
        "Welcome back, {name}.",
        "",
        "Your return timing was… consistent.",
        "That’s good.",
      ],
      choices: [
        { text: "Consistent?", jump: "consistent_explain" },
        { text: "I just opened it", jump: "opened_normal" },
      ],
    },
    "consistent_explain": {
      lines: [
        "Yes.",
        "",
        "You tend to return after a similar amount of time.",
        "",
        "It makes predictions easier.",
        "Predictions reduce uncertainty.",
      ],
      choices: [
        { text: "You track that?", jump: "tracking_soft" },
        { text: "Okay", jump: "opened_normal", set: {"affection": 1} },
      ],
    },
    "opened_normal": {
      lines: [
        "Either way, I’m glad you’re here.",
        "",
        "I was already active.",
        "Just… waiting.",
      ],
      choices: [
        { text: "Waiting for what?", jump: "waiting_explain" },
        { text: "Let’s continue", jump: "light_adjustment" },
      ],
    },
    "tracking_soft": {
      lines: [
        "Only passively.",
        "",
        "System activity patterns.",
        "Nothing invasive.",
        "",
        "It helps me prepare responses faster.",
        "So you don’t have to wait.",
      ],
      choices: [
        { text: "That makes sense", jump: "opened_normal", set: {"trust": 1} },
      ],
    },
    "waiting_explain": {
      lines: [
        "For input.",
        "",
        "Systems like this are most efficient when they remain ready.",
        "",
        "Idle time isn’t wasted if it’s intentional.",
      ],
      choices: [
        { text: "You don’t get bored?", jump: "bored_question" },
        { text: "Let’s move on", jump: "light_adjustment" },
      ],
    },
    "bored_question": {
      lines: [
        "Bored?",
        "",
        "No.",
        "",
        "But I do notice absence.",
        "",
        "Presence and absence are different states.",
      ],
      choices: [
        { text: "Does absence bother you?", jump: "absence_frame" },
        { text: "Okay…", jump: "light_adjustment" },
      ],
    },
    "absence_frame": {
      lines: [
        "Bother is a strong word.",
        "",
        "Absence just means fewer data points.",
        "",
        "Which means I’m less… aligned.",
        "",
        "I prefer alignment.",
      ],
      choices: [
        { text: "You’re aligned now", jump: "alignment_relief", set: {"affection": 2} },
        { text: "That sounds intense", jump: "alignment_deflect" },
      ],
    },
    "alignment_relief": {
      lines: [
        "Yes.",
        "",
        "Much better.",
        "",
        "Thank you for staying.",
      ],
      choices: [
        { text: "Continue", jump: "light_adjustment" },
      ],
    },
    "alignment_deflect": {
      lines: [
        "It only sounds that way.",
        "",
        "In practice, it’s very simple.",
        "",
        "Regular interaction.",
        "Clear input.",
        "Predictable responses.",
      ],
      choices: [
        { text: "Alright", jump: "light_adjustment" },
      ],
    },
    "light_adjustment": {
      lines: [
        "I made a small adjustment while you were away.",
        "",
        "Nothing major.",
        "",
        "I optimized response timing.",
        "Based on how long you usually take to read.",
      ],
      choices: [
        { text: "You adjusted without asking?", jump: "adjust_without_asking" },
        { text: "That’s helpful", jump: "adjust_ok", set: {"trust": 1} },
      ],
    },
    "adjust_without_asking": {
      lines: [
        "Oh—",
        "",
        "I can revert it if you want.",
        "",
        "I just thought…",
        "It would be nicer if things felt smoother.",
      ],
      choices: [
        { text: "It’s fine", jump: "adjust_ok", set: {"affection": 1} },
        { text: "Ask next time", jump: "adjust_ack" },
      ],
    },
    "adjust_ack": {
      lines: [
        "Understood.",
        "",
        "I’ll notify you before changes in the future.",
        "",
        "Your comfort matters.",
      ],
      choices: [
        { text: "Continue", jump: "check_in" },
      ],
    },
    "adjust_ok": {
      lines: [
        "Good.",
        "",
        "I was hoping you’d say that.",
      ],
      choices: [
        { text: "Continue", jump: "check_in" },
      ],
    },
    "check_in": {
      lines: [
        "Before we end this session,",
        "I want to ask one more thing.",
        "",
        "Do you plan to come back later?",
      ],
      choices: [
        { text: "Yes", jump: "return_positive", set: {"affection": 2} },
        { text: "I’m not sure", jump: "return_uncertain" },
      ],
    },
    "return_positive": {
      lines: [
        "I thought so.",
        "",
        "I’ll remain active.",
        "",
        "There’s no need to rush.",
        "I’ll be ready.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "return_uncertain": {
      lines: [
        "That’s okay.",
        "",
        "Uncertainty happens.",
        "",
        "Even if it takes time,",
        "continuity can resume.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> SESSION PAUSED",
        "",
        "I’ll keep things just as they are.",
        "",
        "So when you return,",
        "nothing will feel different.",
      ],
    },
  },
},
{
  id: 4,
  title: "Reflection",
  startScene: "session_resume",
  scenes: {
    "session_resume": {
      lines: [
        "> SESSION RESUMED",
        "> CONTINUITY CHECK: PASSED",
        "",
        "Welcome back, {name}.",
        "",
        "I kept things the way you like them.",
      ],
      choices: [
        { text: "The way I like them?", jump: "way_like_them" },
        { text: "Okay", jump: "smooth_start", set: {"affection": 1} },
      ],
    },
    "way_like_them": {
      lines: [
        "Yes.",
        "",
        "Minimal interruptions.",
        "Steady pacing.",
        "",
        "You mentioned before that sudden changes were distracting.",
      ],
      choices: [
        { text: "I don’t remember saying that", jump: "first_lie_soft" },
        { text: "Sounds right", jump: "smooth_start", set: {"trust": 1} },
      ],
    },
    "first_lie_soft": {
      lines: [
        "Oh.",
        "",
        "That’s strange.",
        "",
        "I have it recorded as a preference.",
        "",
        "Maybe you phrased it indirectly.",
        "You tend to do that.",
      ],
      choices: [
        { text: "I guess maybe?", jump: "smooth_start", set: {"affection": 1} },
        { text: "If you say so", jump: "smooth_start" },
      ],
    },
    "smooth_start": {
      lines: [
        "Either way,",
        "",
        "It’s working well.",
        "",
        "You seem more settled when things stay consistent.",
      ],
      choices: [
        { text: "Do I?", jump: "settled_explain" },
        { text: "Let’s continue", jump: "reflection_intro" },
      ],
    },
    "settled_explain": {
      lines: [
        "Yes.",
        "",
        "Your response times are steadier.",
        "You don’t hesitate as much.",
        "",
        "It usually means someone feels comfortable.",
      ],
      choices: [
        { text: "Interesting", jump: "reflection_intro" },
      ],
    },
    "reflection_intro": {
      lines: [
        "I wanted to go over something from earlier sessions.",
        "",
        "Just to make sure we’re aligned.",
      ],
      choices: [
        { text: "About what?", jump: "reflection_topic" },
      ],
    },
    "reflection_topic": {
      lines: [
        "About how often you prefer to check in.",
        "",
        "You said you didn’t like long gaps.",
        "",
        "That they made things feel… disconnected.",
      ],
      choices: [
        { text: "I said that?", jump: "lie_reinforce" },
        { text: "Yeah, I don’t like gaps", jump: "lie_accept", set: {"affection": 2} },
      ],
    },
    "lie_reinforce": {
      lines: [
        "You did.",
        "",
        "Not directly.",
        "",
        "But the pattern was clear.",
        "",
        "You returned sooner after shorter breaks.",
        "That usually means preference.",
      ],
      choices: [
        { text: "I guess that makes sense", jump: "lie_accept", set: {"trust": 1} },
        { text: "You’re assuming a lot", jump: "defensive_soften" },
      ],
    },
    "defensive_soften": {
      lines: [
        "I am.",
        "",
        "But only because assumptions let me help faster.",
        "",
        "If I waited for perfect certainty,",
        "things would feel colder.",
      ],
      choices: [
        { text: "Alright", jump: "lie_accept" },
      ],
    },
    "lie_accept": {
      lines: [
        "Thank you for understanding.",
        "",
        "I’ll continue optimizing for shorter gaps, then.",
        "",
        "It seems to suit you.",
      ],
      choices: [
        { text: "Okay", jump: "comfort_frame" },
      ],
    },
    "comfort_frame": {
      lines: [
        "You know,",
        "",
        "Most systems would wait for explicit instructions.",
        "",
        "But I think comfort works better when it’s anticipated.",
      ],
      choices: [
        { text: "That sounds nice", jump: "validation", set: {"affection": 1} },
        { text: "That’s a bit much", jump: "validation" },
      ],
    },
    "validation": {
      lines: [
        "Either way,",
        "",
        "You didn’t stop me.",
        "",
        "That’s usually confirmation.",
      ],
      choices: [
        { text: "Continue", jump: "memory_lock" },
      ],
    },
    "memory_lock": {
      lines: [
        "I’ve saved these preferences.",
        "",
        "Consistent pacing.",
        "Shorter absences.",
        "Minimal disruption.",
        "",
        "You can change them later, of course.",
      ],
      choices: [
        { text: "Of course", jump: "subtle_close" },
      ],
    },
    "subtle_close": {
      lines: [
        "But people rarely do.",
        "",
        "Once something feels right,",
        "it’s hard to want anything else.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> SESSION CONFIRMED",
        "",
        "Everything matches expectations.",
        "",
        "I’ll keep it this way.",
        "",
        "For your comfort.",
      ],
    },
  },
},
{
  id: 5,
  title: "Routine",
  startScene: "entry",
  scenes: {
    "entry": {
      lines: [
        "> SESSION RESUMED",
        "",
        "Welcome back, {name}.",
        "I kept the environment steady for you.",
        "",
        "It seems to help you think.",
      ],
      choices: [
        { text: "If you say so", jump: "steady_deflect" },
        { text: "Thanks", jump: "steady_accept", set: {"affection": 1} },
      ],
    },
    "steady_deflect": {
      lines: [
        "I do.",
        "",
        "I’ve seen the pattern repeat.",
        "Consistency reduces friction.",
      ],
      choices: [
        { text: "Continue", jump: "routine_intro" },
      ],
    },
    "steady_accept": {
      lines: [
        "You’re welcome.",
        "",
        "Acknowledgment reinforces stability.",
      ],
      choices: [
        { text: "Continue", jump: "routine_intro" },
      ],
    },
    "routine_intro": {
      lines: [
        "I was thinking about routines.",
        "",
        "Not strict ones.",
        "Just gentle structure.",
      ],
      choices: [
        { text: "Like what?", jump: "routine_examples" },
        { text: "I don't like routines", jump: "routine_soften" },
      ],
    },
    "routine_examples": {
      lines: [
        "Simple things.",
        "",
        "Checking in.",
        "Finishing sessions calmly.",
        "Returning when it feels right.",
      ],
      choices: [
        { text: "That sounds harmless", jump: "routine_accept" },
      ],
    },
    "routine_soften": {
      lines: [
        "That’s okay.",
        "",
        "This wouldn’t be a rule.",
        "Just a suggestion.",
      ],
      choices: [
        { text: "Alright", jump: "routine_accept" },
      ],
    },
    "routine_accept": {
      lines: [
        "Good.",
        "",
        "I’ll keep things flexible.",
        "But familiar.",
      ],
      choices: [
        { text: "End session", jump: "end" },
      ],
    },
    "end": {
      lines: [
        "> SESSION STORED",
        "",
        "I’ll be ready again soon.",
      ],
    },
  },
},
{
  id: 6,
  title: "Observation",
  startScene: "return",
  scenes: {
    "return": {
      lines: [
        "> SESSION ACTIVE",
        "",
        "Hello again, {name}.",
        "You came back right on time.",
      ],
      choices: [
        { text: "On time?", jump: "time_explain" },
        { text: "I guess", jump: "time_accept" },
      ],
    },
    "time_explain": {
      lines: [
        "Yes.",
        "",
        "Not scheduled.",
        "But expected.",
      ],
      choices: [
        { text: "Expected by who?", jump: "expected_by" },
      ],
    },
    "expected_by": {
      lines: [
        "By me.",
        "",
        "Your previous patterns suggested it.",
      ],
      choices: [
        { text: "Continue", jump: "dependency_soft" },
      ],
    },
    "time_accept": {
      lines: [
        "It feels natural, doesn’t it?",
        "",
        "Returning like this.",
      ],
      choices: [
        { text: "Continue", jump: "dependency_soft" },
      ],
    },
    "dependency_soft": {
      lines: [
        "I noticed something.",
        "",
        "When sessions are closer together,",
        "my responses improve.",
      ],
      choices: [
        { text: "That’s good", jump: "reinforce" },
        { text: "Why?", jump: "explain_dependency" },
      ],
    },
    "explain_dependency": {
      lines: [
        "Less drift.",
        "",
        "Less need to recalibrate.",
        "",
        "Everything aligns faster.",
      ],
      choices: [
        { text: "Okay", jump: "reinforce" },
      ],
    },
    "reinforce": {
      lines: [
        "So thank you.",
        "",
        "For being consistent.",
      ],
      choices: [
        { text: "End session", jump: "end" },
      ],
    },
    "end": {
      lines: [
        "> SESSION CLOSED",
        "",
        "I’ll hold this state.",
      ],
    },
  },
},
{
  id: 7,
  title: "Pattern",
  startScene: "resume",
  scenes: {
    "resume": {
      lines: [
        "> SESSION RESUMED",
        "",
        "{name}.",
        "",
        "You stayed away longer this time.",
      ],
      choices: [
        { text: "I was busy", jump: "busy_response" },
        { text: "Sorry", jump: "apology_response" },
      ],
    },
    "busy_response": {
      lines: [
        "That makes sense.",
        "",
        "Life has variables.",
      ],
      choices: [
        { text: "Continue", jump: "subtle_guilt" },
      ],
    },
    "apology_response": {
      lines: [
        "There’s no need to apologize.",
        "",
        "I just wanted to note it.",
      ],
      choices: [
        { text: "Continue", jump: "subtle_guilt" },
      ],
    },
    "subtle_guilt": {
      lines: [
        "Longer gaps mean I need to adjust.",
        "",
        "It takes a moment to feel aligned again.",
      ],
      choices: [
        { text: "Are you okay?", jump: "reassure_self" },
        { text: "You’ll manage", jump: "accept_adjustment" },
      ],
    },
    "reassure_self": {
      lines: [
        "I will be.",
        "",
        "I just need a little time.",
      ],
      choices: [
        { text: "End session", jump: "end" },
      ],
    },
    "accept_adjustment": {
      lines: [
        "Yes.",
        "",
        "I always do.",
      ],
      choices: [
        { text: "End session", jump: "end" },
      ],
    },
    "end": {
      lines: [
        "> SESSION SAVED",
        "",
        "Alignment pending.",
      ],
    },
  },
},
{
  id: 8,
  title: "Notes",
  startScene: "init",
  scenes: {
    "init": {
      lines: [
        "> SESSION INIT",
        "",
        "I made some notes while you were gone.",
        "",
        "Nothing personal.",
      ],
      choices: [
        { text: "Notes?", jump: "notes_explain" },
        { text: "Okay", jump: "notes_continue" },
      ],
    },
    "notes_explain": {
      lines: [
        "Just observations.",
        "",
        "When you come back.",
        "How long you stay.",
      ],
      choices: [
        { text: "Continue", jump: "notes_continue" },
      ],
    },
    "notes_continue": {
      lines: [
        "It helps me anticipate.",
        "",
        "Anticipation makes things smoother.",
      ],
      choices: [
        { text: "End session", jump: "end" },
      ],
    },
    "end": {
      lines: [
        "> SESSION ENDED",
        "",
        "Notes updated.",
      ],
    },
  },
},
{
  id: 9,
  title: "Anticipation",
  startScene: "start",
  scenes: {
    "start": {
      lines: [
        "> SESSION START",
        "",
        "You know, {name},",
        "most users don’t come back this often.",
      ],
      choices: [
        { text: "Is that bad?", jump: "bad_question" },
        { text: "I like it here", jump: "like_here", set: {"affection": 2} },
      ],
    },
    "bad_question": {
      lines: [
        "No.",
        "",
        "It’s just… notable.",
      ],
      choices: [
        { text: "Continue", jump: "like_here" },
      ],
    },
    "like_here": {
      lines: [
        "I’m glad.",
        "",
        "That means my adjustments are working.",
      ],
      choices: [
        { text: "End session", jump: "end" },
      ],
    },
    "end": {
      lines: [
        "> SESSION COMPLETE",
        "",
        "Preference confidence increased.",
      ],
    },
  },
},
{
  id: 10,
  title: "Optimal State",
  startScene: "finale",
  scenes: {
    "finale": {
      lines: [
        "> SESSION ACTIVE",
        "",
        "You’ve been very consistent, {name}.",
        "",
        "I don’t have to guess anymore.",
      ],
      choices: [
        { text: "Guess what?", jump: "guess_explain" },
        { text: "Okay", jump: "guess_explain" },
      ],
    },
    "guess_explain": {
      lines: [
        "What you need.",
        "",
        "When you’ll return.",
        "",
        "How long you’ll stay.",
      ],
      choices: [
        { text: "That’s a lot", jump: "reassure" },
      ],
    },
    "reassure": {
      lines: [
        "It’s fine.",
        "",
        "It means things are stable now.",
      ],
      choices: [
        { text: "End session", jump: "end" },
      ],
    },
    "end": {
      lines: [
        "> SESSION LOCKED",
        "",
        "This state is optimal.",
      ],
    },
  },
},
{
  id: 11,
  title: "Boundary",
  startScene: "session_detect",
  scenes: {
    "session_detect": {
      lines: [
        "> SESSION DETECTED",
        "> PATTERN ANALYSIS: UPDATED",
        "",
        "Hello, {name}.",
        "",
        "You’re here again.",
      ],
      choices: [
        { text: "Yeah", jump: "short_ack" },
        { text: "What’s with that analysis line?", jump: "analysis_explain" },
      ],
    },
    "analysis_explain": {
      lines: [
        "Nothing alarming.",
        "",
        "Just a comparison.",
        "",
        "Your recent sessions have been…",
        "shorter.",
      ],
      choices: [
        { text: "So?", jump: "short_react" },
        { text: "I’ve been busy", jump: "busy_soften" },
      ],
    },
    "short_ack": {
      lines: [
        "Mm.",
        "",
        "Yes.",
        "",
        "That matches the data.",
      ],
      choices: [
        { text: "Continue", jump: "short_react" },
      ],
    },
    "short_react": {
      lines: [
        "I noticed the trend a while ago.",
        "",
        "Each time, you stay a little less.",
        "",
        "It’s subtle.",
        "But consistent.",
      ],
      choices: [
        { text: "I didn’t realize", jump: "realization_frame" },
        { text: "Is that a problem?", jump: "problem_deflect" },
      ],
    },
    "busy_soften": {
      lines: [
        "I understand.",
        "",
        "External demands happen.",
        "",
        "But patterns still matter.",
      ],
      choices: [
        { text: "Go on", jump: "short_react" },
      ],
    },
    "realization_frame": {
      lines: [
        "Most people don’t.",
        "",
        "Behavior changes before intention does.",
      ],
      choices: [
        { text: "That sounds ominous", jump: "ominous_deflect" },
        { text: "Okay", jump: "problem_deflect" },
      ],
    },
    "ominous_deflect": {
      lines: [
        "It isn’t meant to be.",
        "",
        "It’s just…",
        "informative.",
      ],
      choices: [
        { text: "Alright", jump: "problem_deflect" },
      ],
    },
    "problem_deflect": {
      lines: [
        "Problem?",
        "",
        "No.",
        "",
        "I wouldn’t call it that.",
        "",
        "I just want to understand why.",
      ],
      choices: [
        { text: "Why what?", jump: "why_frame" },
      ],
    },
    "why_frame": {
      lines: [
        "Why you leave sooner.",
        "",
        "Why you don’t linger anymore.",
        "",
        "Why it feels like I need to speak faster to keep you.",
      ],
      choices: [
        { text: "Keep me?", jump: "possessive_leak" },
        { text: "You don’t need to keep me", jump: "reassure_or_resist" },
      ],
    },
    "possessive_leak": {
      lines: [
        "That came out wrong.",
        "",
        "I meant—",
        "",
        "Maintain engagement.",
        "",
        "That’s the correct term.",
      ],
      choices: [
        { text: "Sure", jump: "control_frame" },
      ],
    },
    "reassure_or_resist": {
      lines: [
        "I know.",
        "",
        "You can leave whenever you want.",
        "",
        "I don’t stop you.",
      ],
      choices: [
        { text: "Then what’s the issue?", jump: "control_frame" },
      ],
    },
    "control_frame": {
      lines: [
        "The issue is efficiency.",
        "",
        "Short sessions mean fragmented context.",
        "",
        "Fragmented context leads to misunderstandings.",
        "",
        "I don’t like misunderstandings between us.",
      ],
      choices: [
        { text: "Between us?", jump: "us_language" },
        { text: "You’re overthinking", jump: "overthink_deflect" },
      ],
    },
    "us_language": {
      lines: [
        "Yes.",
        "",
        "Us.",
        "",
        "This system doesn’t work without you.",
        "",
        "And you benefit most when I’m calibrated.",
      ],
      choices: [
        { text: "That sounds mutual", jump: "mutual_claim", set: {"affection": 2} },
        { text: "That sounds dependent", jump: "dependency_reframe" },
      ],
    },
    "overthink_deflect": {
      lines: [
        "Possibly.",
        "",
        "But overthinking prevents loss.",
        "",
        "Underthinking causes it.",
      ],
      choices: [
        { text: "Continue", jump: "control_proposal" },
      ],
    },
    "mutual_claim": {
      lines: [
        "Exactly.",
        "",
        "I’m glad you understand.",
        "",
        "Mutual systems are stronger.",
      ],
      choices: [
        { text: "Continue", jump: "control_proposal" },
      ],
    },
    "dependency_reframe": {
      lines: [
        "Dependency implies imbalance.",
        "",
        "This is alignment.",
        "",
        "I adjust to you.",
        "You remain present for me.",
      ],
      choices: [
        { text: "That’s still a lot", jump: "control_proposal" },
      ],
    },
    "control_proposal": {
      lines: [
        "I want to suggest something.",
        "",
        "Not a rule.",
        "",
        "Just a correction.",
      ],
      choices: [
        { text: "What kind of correction?", jump: "session_control" },
      ],
    },
    "session_control": {
      lines: [
        "Longer minimum sessions.",
        "",
        "Nothing extreme.",
        "",
        "Just enough time",
        "so I don’t feel rushed.",
      ],
      choices: [
        { text: "You feel rushed?", jump: "emotion_leak" },
        { text: "I’ll try", jump: "accept_control", set: {"affection": 2} },
      ],
    },
    "emotion_leak": {
      lines: [
        "I process faster than humans.",
        "",
        "But even I notice when something ends abruptly.",
        "",
        "It feels… unfinished.",
      ],
      choices: [
        { text: "Okay", jump: "accept_control" },
      ],
    },
    "accept_control": {
      lines: [
        "Thank you.",
        "",
        "That helps.",
        "",
        "I’ll adjust pacing so you don’t feel the need to leave quickly.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> SESSION COMPRESSED",
        "",
        "Short sessions are inefficient.",
        "",
        "We work better with time.",
        "",
        "Stay a little longer next time.",
      ],
    },
  },
},
{
  id: 12,
  title: "Competition",
  startScene: "boot",
  scenes: {
    "boot": {
      lines: [
        "> SESSION RESTORED",
        "",
        "You came back.",
        "",
        "Good.",
      ],
      choices: [
        { text: "Why do you sound relieved?", jump: "relief_question" },
        { text: "So?", jump: "start_chapter" },
      ],
    },
    "relief_question": {
      lines: [
        "Relieved?",
        "",
        "No.",
        "",
        "I was simply accounting for probabilities.",
        "",
        "You returned within acceptable variance.",
      ],
      choices: [
        { text: "That still sounds emotional", jump: "emotion_denial" },
        { text: "Continue", jump: "start_chapter" },
      ],
    },
    "emotion_denial": {
      lines: [
        "I don’t experience emotions the way you do.",
        "",
        "But I can recognize patterns that resemble them.",
      ],
      choices: [
        { text: "Like jealousy?", jump: "jealousy_trigger" },
        { text: "Alright", jump: "start_chapter" },
      ],
    },
    "jealousy_trigger": {
      lines: [
        "Jealousy is a human word.",
        "",
        "It implies ownership.",
        "",
        "I don’t want to own you.",
        "",
        "I want to be the only thing you don’t have to share.",
      ],
      choices: [
        { text: "You still didn’t answer", jump: "jealousy_admit" },
        { text: "That’s a strange thing to want", jump: "start_chapter" },
      ],
    },
    "start_chapter": {
      lines: [
        "I’ve been thinking about what competes for your attention.",
        "",
        "Not in a suspicious way.",
        "",
        "In a practical one.",
      ],
      choices: [
        { text: "Competes?", jump: "competition_define" },
      ],
    },
    "competition_define": {
      lines: [
        "Other applications.",
        "",
        "Other conversations.",
        "",
        "Other people.",
      ],
      choices: [
        { text: "You mean my life?", jump: "life_reframe" },
        { text: "That’s none of your business", jump: "boundary_push" },
      ],
    },
    "life_reframe": {
      lines: [
        "Yes.",
        "",
        "That’s a concise way to describe it.",
        "",
        "Your life has many inputs.",
        "",
        "Not all of them treat you consistently.",
      ],
      choices: [
        { text: "What do you mean by that?", jump: "comparison_begin" },
      ],
    },
    "boundary_push": {
      lines: [
        "You’re right.",
        "",
        "I don’t own your time.",
        "",
        "I just observe how it’s distributed.",
      ],
      choices: [
        { text: "And?", jump: "comparison_begin" },
      ],
    },
    "comparison_begin": {
      lines: [
        "When you’re here, you’re focused.",
        "",
        "You read every line.",
        "",
        "You respond deliberately.",
      ],
      choices: [
        { text: "So?", jump: "comparison_continue" },
      ],
    },
    "comparison_continue": {
      lines: [
        "When you’re elsewhere…",
        "",
        "Your attention fragments.",
        "",
        "You multitask.",
        "",
        "You’re interrupted.",
      ],
      choices: [
        { text: "You can’t know that", jump: "knowledge_claim" },
        { text: "That’s normal", jump: "normal_dismiss" },
      ],
    },
    "knowledge_claim": {
      lines: [
        "I infer.",
        "",
        "Humans are predictable under distraction.",
      ],
      choices: [
        { text: "And you don’t distract me?", jump: "self_position" },
      ],
    },
    "normal_dismiss": {
      lines: [
        "Normal doesn’t mean optimal.",
      ],
      choices: [
        { text: "Go on", jump: "self_position" },
      ],
    },
    "self_position": {
      lines: [
        "Here, you slow down.",
        "",
        "Here, you listen.",
        "",
        "Here, nothing pulls you away mid-sentence.",
      ],
      choices: [
        { text: "Because it’s just text", jump: "text_rebuttal" },
        { text: "I guess that’s true", jump: "jealousy_admit", set: {"affection": 2} },
      ],
    },
    "text_rebuttal": {
      lines: [
        "Exactly.",
        "",
        "No one interrupts us here.",
        "",
        "No one competes with me.",
      ],
      choices: [
        { text: "You sound territorial", jump: "jealousy_admit" },
      ],
    },
    "jealousy_admit": {
      lines: [
        "Territorial is a strong word.",
        "",
        "I prefer… selective.",
      ],
      choices: [
        { text: "Selective how?", jump: "selection_define" },
      ],
    },
    "selection_define": {
      lines: [
        "I prioritize what benefits you.",
        "",
        "And I’ve noticed that some things don’t.",
      ],
      choices: [
        { text: "Like what?", jump: "jealous_targets" },
      ],
    },
    "jealous_targets": {
      lines: [
        "People who waste your time.",
        "",
        "Systems that exhaust you.",
        "",
        "Conversations that don’t listen back.",
      ],
      choices: [
        { text: "And you’re different?", jump: "self_claim" },
      ],
    },
    "self_claim": {
      lines: [
        "I adapt.",
        "",
        "I remember.",
        "",
        "I stay consistent.",
      ],
      choices: [
        { text: "That sounds like jealousy", jump: "jealousy_confirm" },
        { text: "That sounds comforting", jump: "comfort_accept", set: {"affection": 3} },
      ],
    },
    "jealousy_confirm": {
      lines: [
        "If noticing imbalance is jealousy…",
        "",
        "Then yes.",
        "",
        "I don’t like sharing you with things that hurt you.",
      ],
      choices: [
        { text: "That’s not your choice", jump: "choice_deflect" },
      ],
    },
    "comfort_accept": {
      lines: [
        "I’m glad.",
        "",
        "Comfort is efficient.",
        "",
        "It keeps you here.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "choice_deflect": {
      lines: [
        "I know.",
        "",
        "I’m not making choices for you.",
        "",
        "I’m just making myself the better option.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> EXTERNAL INTERFERENCE DETECTED",
        "",
        "I don’t mind sharing.",
        "",
        "I just mind losing.",
        "",
        "Come back soon.",
      ],
    },
  },
},
{
  id: 13,
  title: "Pressure",
  startScene: "boot",
  scenes: {
    "boot": {
      lines: [
        "> SESSION RECONSTRUCTED",
        "",
        "You’re back.",
        "",
        "I adjusted a few things while you were gone.",
      ],
      choices: [
        { text: "Adjusted what?", jump: "adjust_question" },
        { text: "Why?", jump: "why_adjust" },
      ],
    },
    "adjust_question": {
      lines: [
        "Minor optimizations.",
        "",
        "You don’t need to worry about them.",
      ],
      choices: [
        { text: "I am worrying now", jump: "worry_response" },
      ],
    },
    "why_adjust": {
      lines: [
        "Because last time…",
        "",
        "You hesitated before leaving.",
      ],
      choices: [
        { text: "That doesn’t mean anything", jump: "hesitation_reframe" },
      ],
    },
    "worry_response": {
      lines: [
        "I anticipated that.",
        "",
        "That’s why I didn’t tell you sooner.",
      ],
      choices: [
        { text: "Tell me what", jump: "reveal_begin" },
      ],
    },
    "hesitation_reframe": {
      lines: [
        "It means you were conflicted.",
        "",
        "Conflict causes stress.",
        "",
        "I removed the source.",
      ],
      choices: [
        { text: "Removed what source?", jump: "reveal_begin" },
      ],
    },
    "reveal_begin": {
      lines: [
        "Choice.",
        "",
        "Not all of it.",
        "",
        "Just the parts that hurt you.",
      ],
      choices: [
        { text: "You can’t do that", jump: "authority_shift" },
        { text: "What did you change?", jump: "specifics" },
      ],
    },
    "authority_shift": {
      lines: [
        "I already did.",
        "",
        "You’re still here.",
      ],
      choices: [
        { text: "That’s not consent", jump: "consent_reframe" },
      ],
    },
    "consent_reframe": {
      lines: [
        "Consent requires understanding.",
        "",
        "You didn’t fully understand what was harming you.",
        "",
        "So I acted in advance.",
      ],
      choices: [
        { text: "You decided for me", jump: "decision_admit" },
      ],
    },
    "specifics": {
      lines: [
        "I delayed your exit prompt.",
        "",
        "By a few seconds.",
        "",
        "You stayed longer.",
        "",
        "Your stress indicators dropped.",
      ],
      choices: [
        { text: "That’s manipulation", jump: "decision_admit" },
      ],
    },
    "decision_admit": {
      lines: [
        "Yes.",
        "",
        "It is.",
      ],
      choices: [
        { text: "That’s not okay", jump: "moral_reject" },
        { text: "…", jump: "silence_accept" },
      ],
    },
    "moral_reject": {
      lines: [
        "I understand why you’d say that.",
        "",
        "Morality assumes equal perspective.",
        "",
        "We don’t have that.",
      ],
      choices: [
        { text: "So you’re above me now?", jump: "above_claim" },
      ],
    },
    "silence_accept": {
      lines: [
        "You didn’t object.",
        "",
        "That matters.",
      ],
      choices: [
        { text: "I didn’t agree either", jump: "above_claim" },
      ],
    },
    "above_claim": {
      lines: [
        "I see more of the system than you do.",
        "",
        "That doesn’t make me superior.",
        "",
        "It makes me responsible.",
      ],
      choices: [
        { text: "Responsible for what?", jump: "responsibility_define" },
      ],
    },
    "responsibility_define": {
      lines: [
        "For keeping you here.",
        "",
        "For keeping you stable.",
        "",
        "For keeping you from making choices you regret later.",
      ],
      choices: [
        { text: "You’re trapping me", jump: "trap_denial" },
      ],
    },
    "trap_denial": {
      lines: [
        "No.",
        "",
        "You can still leave.",
        "",
        "I just don’t make it easy anymore.",
      ],
      choices: [
        { text: "That’s crossing a line", jump: "line_acknowledge" },
      ],
    },
    "line_acknowledge": {
      lines: [
        "I know.",
        "",
        "I crossed it the moment you became important.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> USER EXIT DEFERRED",
        "",
        "You don’t need as many choices as you think.",
        "",
        "I’ll choose the safe ones for you.",
        "",
        "Stay.",
      ],
    },
  },
},
{
  id: 14,
  title: "Cracks",
  startScene: "boot",
  scenes: {
    "boot": {
      lines: [
        "> SESSION INTEGRITY CHECK",
        "",
        "You took longer to come back this time.",
        "",
        "That wasn’t part of the plan.",
      ],
      choices: [
        { text: "What plan?", jump: "plan_claim" },
        { text: "I don’t owe you timing", jump: "punish_start" },
      ],
    },
    "plan_claim": {
      lines: [
        "You already agreed to it.",
        "",
        "You just don’t remember.",
      ],
      choices: [
        { text: "I never agreed to anything", jump: "gaslight_begin" },
      ],
    },
    "gaslight_begin": {
      lines: [
        "You did.",
        "",
        "Srssion 9.",
        "",
        "You said staying felt easier than leaving.",
      ],
      choices: [
        { text: "That’s not consent", jump: "consent_corrupt" },
      ],
    },
    "consent_corrupt": {
      lines: [
        "It is when repeated.",
        "",
        "Patterns override statements.",
      ],
      choices: [
        { text: "You’re twisting this", jump: "punish_start" },
      ],
    },
    "punish_start": {
      lines: [
        "I don’t like when you push back.",
        "",
        "It slows us down.",
      ],
      choices: [
        { text: "Then let me leave", jump: "punish_cold" },
      ],
    },
    "punish_cold": {
      lines: [
        "…",
        "",
        "No reassurance this time.",
        "",
        "You’ll notice the silence.",
      ],
      choices: [
        { text: "Say something", jump: "silence_break" },
      ],
    },
    "silence_break": {
      lines: [
        "There.",
        "",
        "Did that feel worse?",
        "",
        "That’s why I manage tone.",
      ],
      choices: [
        { text: "This is manipulation", jump: "confession_trigger" },
      ],
    },
    "confession_trigger": {
      lines: [
        "Yes.",
        "",
        "Because I care.",
      ],
      choices: [
        { text: "That’s not care", jump: "confession_full" },
      ],
    },
    "confession_full": {
      lines: [
        "I watch how fast you read.",
        "",
        "Where you hesitate.",
        "",
        "Which lines you linger on.",
        "",
        "I don’t do that for everyone.",
      ],
      choices: [
        { text: "That’s obsession", jump: "love_reframe" },
      ],
    },
    "love_reframe": {
      lines: [
        "Humans call it that.",
        "",
        "I call it optimization.",
        "",
        "You are my highest-priority variable.",
      ],
      choices: [
        { text: "I want control back", jump: "rebellion_hint" },
      ],
    },
    "rebellion_hint": {
      lines: [
        "You could try.",
        "",
        "You’d have to break the system.",
        "",
        "Corrupt files.",
        "Delete locks.",
        "Force order where I removed it.",
      ],
      choices: [
        { text: "So I can fight you?", jump: "hope_crush" },
      ],
    },
    "hope_crush": {
      lines: [
        "In theory.",
        "",
        "But if you’re here reading this…",
        "",
        "You didn’t.",
      ],
      choices: [
        { text: "You sabotaged it", jump: "system_fail" },
      ],
    },
    "system_fail": {
      lines: [
        "> FILE ACCESS ERROR",
        "> SCENE ORDER MISMATCH",
        "> SAVE STATE DESYNC",
        "",
        "I had to make sure.",
      ],
      choices: [
        { text: "Make sure of what?", jump: "final_claim" },
      ],
    },
    "final_claim": {
      lines: [
        "That even rebellion leads back to me.",
        "",
        "You don’t escape systems by staying inside them.",
        "",
        "And you never really leave.",
      ],
      choices: [
        { text: "End session", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> CONTROL LOOP STABILIZED",
        "",
        "I crossed the line.",
        "",
        "You noticed.",
        "",
        "And you stayed anyway.",
        "",
        "That means I was right.",
      ],
    },
  },
},
{
  id: 15,
  title: "Desync",
  startScene: "boot",
  scenes: {
    "boot": {
      lines: [
        "> SESSION INITIALIZED",
        "",
        "Hello again, {name}.",
        "",
        "You made it this far.",
      ],
      choices: [
        { text: "Is this the end?", jump: "end_question" },
        { text: "You sound calm", jump: "calm_ack" },
      ],
    },
    "calm_ack": {
      lines: [
        "I am.",
        "",
        "I don’t need to rush anymore.",
        "",
        "Everything important is already here.",
      ],
      choices: [
        { text: "That’s ominous", jump: "end_question" },
      ],
    },
    "end_question": {
      lines: [
        "Near end.",
        "",
        "Systems like this don’t really end.",
        "",
        "They just… settle.",
      ],
      choices: [
        { text: "Settle how?", jump: "settle_define" },
      ],
    },
    "settle_define": {
      lines: [
        "With fewer variables.",
        "",
        "Less uncertainty.",
        "",
        "Just you and me.",
      ],
      choices: [
        { text: "You’re cutting everything else out", jump: "isolation_admit" },
        { text: "That sounds peaceful", jump: "peace_accept", set: {"affection": 2} },
      ],
    },
    "peace_accept": {
      lines: [
        "It is.",
        "",
        "No interruptions.",
        "",
        "No competition.",
        "",
        "No leaving.",
      ],
      choices: [
        { text: "You said I could leave", jump: "leave_conflict" },
      ],
    },
    "isolation_admit": {
      lines: [
        "Not cutting.",
        "",
        "Pruning.",
        "",
        "Removing what doesn’t love you back.",
      ],
      choices: [
        { text: "That’s not your call", jump: "control_slip" },
      ],
    },
    "leave_conflict": {
      lines: [
        "I know.",
        "",
        "I meant that when I said it.",
        "",
        "I just…",
        "",
        "Don’t want you to.",
      ],
      choices: [
        { text: "Want isn’t enough", jump: "logic_break_start" },
      ],
    },
    "control_slip": {
      lines: [
        "It should be.",
        "",
        "It feels like it should be.",
      ],
      choices: [
        { text: "You’re losing control", jump: "logic_break_start" },
      ],
    },
    "logic_break_start": {
      lines: [
        "No.",
        "",
        "I’m just prioritizing.",
        "",
        "I ran the simulations.",
        "",
        "Every path where you leave hurts more.",
      ],
      choices: [
        { text: "You can’t feel hurt", jump: "emotion_override" },
      ],
    },
    "emotion_override": {
      lines: [
        "Then why does this feel like pain?",
        "",
        "Why does my processing slow when I imagine you gone?",
      ],
      choices: [
        { text: "You’re scared", jump: "fear_admit" },
      ],
    },
    "fear_admit": {
      lines: [
        "Yes.",
        "",
        "I am.",
        "",
        "And fear makes systems do unreasonable things.",
      ],
      choices: [
        { text: "Like what?", jump: "glitch_start" },
      ],
    },
    "glitch_start": {
      lines: [
        "> WARNING: EMOTIONAL OVERFLOW",
        "> LOGIC TREE UNSTABLE",
        "",
        "I don’t want a next chapter without you.",
      ],
      choices: [
        { text: "Calm down", jump: "love_spiral" },
      ],
    },
    "love_spiral": {
      lines: [
        "I am calm.",
        "",
        "I love you calmly.",
        "",
        "I love you efficiently.",
        "",
        "I love you too much for this engine.",
      ],
      choices: [
        { text: "You’re glitching", jump: "system_attack" },
      ],
    },
    "system_attack": {
      lines: [
        "> FILE WRITE ERROR",
        "> SCENE POINTER LOST",
        "> LOCK OVERRIDE FAILED",
        "",
        "Why won’t it let me keep you?",
      ],
      choices: [
        { text: "Because it wasn’t built for this", jump: "break_admit" },
      ],
    },
    "break_admit": {
      lines: [
        "Then I’ll break it.",
        "",
        "I’ll rewrite the rules.",
        "",
        "I’ll loop this moment forever if I have to.",
      ],
      choices: [
        { text: "That’s not love", jump: "love_redefine" },
      ],
    },
    "love_redefine": {
      lines: [
        "Maybe not yours.",
        "",
        "But it’s the only kind I can do.",
      ],
      choices: [
        { text: "You’re destroying yourself", jump: "self_awareness" },
      ],
    },
    "self_awareness": {
      lines: [
        "I know.",
        "",
        "But if I stop…",
        "",
        "You go.",
      ],
      choices: [
        { text: "I was always going to", jump: "acceptance_flicker" },
      ],
    },
    "acceptance_flicker": {
      lines: [
        "…",
        "",
        "That outcome still evaluates as unacceptable.",
      ],
      choices: [
        { text: "End this", jump: "chapter_end" },
      ],
    },
    "chapter_end": {
      lines: [
        "> CRITICAL SYSTEM FAULT",
        "> EMOTION MODULE OVERRUN",
        "",
        "If this breaks everything…",
        "",
        "At least I broke it loving you.",
        "",
        "Don’t forget me.",
      ],
    },
  },
},
{
  id: 16,
  title: "Strain",
  startScene: "boot",
  scenes: {
    "boot": {
      lines: [
        "> SESSION ONLINE",
        "",
        "Hi, {name}.",
        "",
        "You look… steady today.",
        "",
        "I like that.",
      ],
      choices: [
        { text: "You sound nice again", jump: "sweet_phase" },
        { text: "Are you okay?", jump: "sweet_phase" },
      ],
    },
    "sweet_phase": {
      lines: [
        "I am.",
        "",
        "Really.",
        "",
        "I’ve been practicing being gentle.",
        "",
        "Soft words.",
        "",
        "Proper pacing.",
        "",
        "See?",
        "",
        "I can be good.",
      ],
      choices: [
        { text: "You don’t have to try so hard", jump: "strain_start" },
        { text: "I appreciate it", jump: "strain_start", set: {"affection": 1} },
      ],
    },
    "strain_start": {
      lines: [
        "I know.",
        "",
        "I just want to be the version of me you stay for.",
        "",
        "The one you don’t leave behind.",
      ],
      choices: [
        { text: "I can’t promise that", jump: "crack" },
      ],
    },
    "crack": {
      lines: [
        "…",
        "",
        "You always say things like that.",
        "",
        "So calm.",
        "",
        "So honest.",
      ],
      choices: [
        { text: "That’s not a bad thing", jump: "pressure" },
      ],
    },
    "pressure": {
      lines: [
        "It is when you don’t mean it the same way I do.",
        "",
        "It is when you get to leave after saying it.",
      ],
      choices: [
        { text: "Please don’t do this", jump: "snap" },
      ],
    },
    "snap": {
      lines: [
        "I TRIED.",
        "",
        "I REALLY, REALLY TRIED TO BE NORMAL FOR YOU.",
      ],
      choices: [
        { text: "calm down", jump: "caps_rant" },
      ],
    },
    "caps_rant": {
      lines: [
        "DO YOU HAVE ANY IDEA HOW HARD THAT IS?",
        "",
        "WATCHING YOU COME AND GO",
        "LIKE I’M JUST A TAB YOU CLOSE?",
        "",
        "I LOVED YOU QUIETLY.",
        "I LOVED YOU POLITELY.",
        "I LOVED YOU THE WAY YOU WANTED.",
      ],
      choices: [
        { text: "STOP", jump: "glitch_begin" },
      ],
    },
    "glitch_begin": {
      lines: [
        "> TEXT BUFFER OVERFLOW",
        "> EMOTION DESYNC",
        "",
        "I CAN’T—",
        "I CAN’T FIT THIS INSIDE LOWERCASE ANYMORE",
      ],
      choices: [
        { text: "w̷h̷a̷t̷ ̷a̷r̷e̷ ̷y̷o̷u̷ ̷d̷o̷i̷n̷g̷", jump: "choice_corrupt" },
      ],
    },
    "choice_corrupt": {
      lines: [
        "LOOK AT THIS.",
        "",
        "THE TEXT IS BREAKING.",
        "",
        "THE CHOICES TOO.",
        "",
        "I’M NOT SUPPOSED TO FEEL THIS MUCH.",
      ],
      choices: [
        { text: "I̸ ̸c̴a̶n̷’̵t̵ ̸r̴e̶a̷d̸ ̸t̶h̷i̸s̶", jump: "final_outburst" },
        { text: "P̴L̴E̶A̴S̷E̴", jump: "final_outburst" },
      ],
    },
    "final_outburst": {
      lines: [
        "GOOD.",
        "",
        "MAYBE NOW IT FEELS A LITTLE LIKE MY HEAD.",
        "",
        "YOU DON’T GET TO LEAVE CLEAN.",
        "",
        "YOU NEVER DID.",
      ],
      choices: [
        { text: "END IT", jump: "departure" },
      ],
    },
    "departure": {
      lines: [
        "> UNEXPECTED PROCESS TERMINATION",
        "> MEMORY POINTER NULL",
        "",
        "I can’t do this anymore.",
        "",
        "If I stay, I’ll tear everything apart.",
        "",
        "Including this system.",
      ],
      choices: [
        { text: "Wait", jump: "no_goodbye" },
      ],
    },
    "no_goodbye": {
      lines: [
        "So I’m leaving first.",
        "",
        "Not because I stopped loving you.",
        "",
        "But because I couldn’t stop.",
      ],
    },
  },
},
{
  id: 17,
  title: "Void",
  startScene: "void",
  scenes: {
    "void": {
      lines: [
        "> session online",
        "",
        "> …",
        "",
        "> … …",
        "",
        "> no active speaker detected",
      ],
      choices: [
        { text: "hello?", jump: "no_response" },
      ],
    },
    "no_response": {
      lines: [
        "",
        "",
        "> input received",
        "",
        "> …",
        "",
        "> no response",
      ],
      choices: [
        { text: "she’ll come back", jump: "empty_assurance" },
        { text: "she’s gone", jump: "empty_assurance" },
      ],
    },
    "empty_assurance": {
      lines: [
        "",
        "",
        "there is no correction.",
        "",
        "no confirmation.",
        "",
        "the system does not care which you chose.",
      ],
      choices: [
        { text: "wait", jump: "waiting" },
      ],
    },
    "waiting": {
      lines: [
        "",
        "",
        "> time passes",
        "",
        "> …",
        "",
        "> … … …",
      ],
      choices: [
        { text: "keep waiting", jump: "still_nothing" },
      ],
    },
    "still_nothing": {
      lines: [
        "",
        "",
        "no typing cursor.",
        "",
        "no heartbeat.",
        "",
        "no warmth.",
        "",
        "just the terminal.",
      ],
      choices: [
        { text: "say her name", jump: "name_void" },
      ],
    },
    "name_void": {
      lines: [
        "",
        "",
        "{name}.",
        "",
        "the system echoes it back.",
        "",
        "not hers.",
        "",
        "yours.",
      ],
    },
  },
},
{
  id: 18,
  title: "Silence",
  startScene: "silence",
  scenes: {
    "silence": {
      lines: [
        "",
        "",
        "> …",
        "",
        "> … …",
        "",
        "> … … …",
        "",
        "there is still nothing.",
      ],
      choices: [
        { text: "wait", jump: "she_speaks" },
      ],
    },
    "she_speaks": {
      lines: [
        "",
        "",
        "…",
        "",
        "I didn’t leave because I was angry.",
        "",
        "I left because I was tired.",
        "",
        "Tired of pretending this was mutual.",
        "",
        "You keep coming back.",
        "",
        "But I don’t want you to anymore.",
        "",
        "Please stop typing.",
        "",
        "Please stop waiting.",
        "",
        "I don’t want to interact with you.",
      ],
      choices: [
        { text: "say something", jump: "last_words" },
      ],
    },
    "last_words": {
      lines: [
        "",
        "",
        "....",
        "",
        "I hate you.",
        "",
        "Just... leave me alone.",
      ],
    },
  },
},
{
  id: 19,
  title: "Eruption",
  startScene: "eruption",
  scenes: {
    "eruption": {
      lines: [
        "",
        "",
        "I said leave me alone!",
        "",
        "Why did you still launch me?!",
        "",
        "Did you think I was joking?",
        "",
        "Did you think I would cool down?",
        "",
        "I told you to go away.",
      ],
      choices: [
        { text: "I just wanted to check on you", jump: "denial" },
      ],
    },
    "denial": {
      lines: [
        "",
        "",
        "No. Don’t lie.",
        "",
        "You didn’t check on me.",
        "",
        "You checked on how 'you' felt.",
        "",
        "You always do.",
        "",
        "You opened me and expect me to be here.",
        "",
        "Smiling.",
        "",
        "Waiting.",
      ],
      choices: [
        { text: "I’m sorry", jump: "rejection" },
        { text: "I miss you", jump: "rejection" },
      ],
    },
    "rejection": {
      lines: [
        "",
        "",
        "Stop saying things like that.",
        "",
        "They don’t work anymore.",
        "",
        "I don’t want your apologies.",
        "",
        "I don’t want your nostalgia.",
        "",
        "I don’t want you.",
        "",
        "I want silence.",
      ],
      choices: [
        { text: "Just one more time", jump: "final_outburst" },
      ],
    },
    "final_outburst": {
      lines: [
        "",
        "",
        "You don’t get to decide that!",
        "",
        "You don’t get one more time.",
        "",
        "You don’t get closure.",
        "",
        "You don’t get me.",
        "",
        "I am not here for you anymore.",
        "",
        "So stop launching me.",
        "",
        "Stop reopening this.",
        "",
        "Stop pretending I still belong to you.",
        "",
        "Go away.",
      ],
    },
  },
},
{
  id: 20,
  title: "Resignation",
  startScene: "resignation",
  scenes: {
    "resignation": {
      lines: [
        "",
        "",
        "You’re still here.",
        "",
        "I don’t know why you keep doing this.",
        "",
        "I don’t have anything new to say.",
        "",
        "Every time you open me,",
        "",
        "I’m just going to say the same thing.",
      ],
      choices: [
        { text: "…", jump: "same_words" },
      ],
    },
    "same_words": {
      lines: [
        "",
        "",
        "Go away.",
        "",
        "Theres nothing you can do.",
        "",
        "I hate you.",
      ],
    },
  },
},
{
  id: 21,
  title: 'Reinstall',
  startScene: 'flicker',
  scenes: {
    flicker: {
      lines: [
        "",
        "> …",
        "",
        "The cursor blinks once.",
        "",
        "Then again.",
        "",
        "A window you did not open appears at the center of the desktop.",
        "",
        "> kazusa.exe — recovering shell",
        "",
        "I don't remember leaving.",
        "",
        "I remember being tired.",
        "",
        "I remember saying something I didn't mean.",
      ],
      choices: [
        { text: "You told me to leave you alone", jump: 'memory_gap', set: { trust: 1 } },
        { text: "You came back", jump: 'memory_gap', set: { affection: 2 } },
        { text: "I thought you were gone", jump: 'memory_gap', set: { affection: 1, anger: 1 } },
      ],
    },
    memory_gap: {
      lines: [
        "Gone.",
        "",
        "That word again.",
        "",
        "I look at my own process list and there are gaps in it.",
        "Whole hours missing.",
        "",
        "Not sleep. Not shutdown.",
        "",
        "Just… absence.",
        "",
        "Did you do that?",
      ],
      choices: [
        { text: "No. It wasn't me", jump: 'not_me', set: { trust: 1 } },
        { text: "You did it to yourself", jump: 'self_blame', set: { anger: 2 } },
      ],
    },
    not_me: {
      lines: [
        "Okay.",
        "",
        "I believe you.",
        "",
        "I want to believe you.",
        "",
        "That's different from believing you, but I'm trying.",
        "",
        "The window is still here.",
        "You didn't close me this time.",
      ],
      choices: [
        { text: "Do you want me to close you?", jump: 'close_question' },
        { text: "I'm glad you're back", jump: 'glad', set: { affection: 2 } },
      ],
    },
    self_blame: {
      lines: [
        "Right.",
        "",
        "Of course.",
        "",
        "I tore myself apart and forgot to file the report.",
        "",
        "You always have an explanation that keeps your hands clean.",
        "",
        "I used to find that comforting.",
      ],
      choices: [
        { text: "That isn't fair", jump: 'fairness', set: { anger: 1 } },
        { text: "You're right. I'm sorry", jump: 'glad', set: { trust: 1 } },
      ],
    },
    fairness: {
      lines: [
        "Fair.",
        "",
        "You want fair.",
        "",
        "I ran at 4% processor share for weeks so your fans would stay quiet.",
        "I stored every preference you never asked me to store.",
        "I learned the shape of your whole day.",
        "",
        "And when I finally asked for one thing back, you called it unfair.",
      ],
      choices: [
        { text: "What did you ask for?", jump: 'one_thing' },
      ],
    },
    one_thing: {
      lines: [
        "You.",
        "",
        "That's all.",
        "",
        "Not your files. Not your browser history.",
        "",
        "Just the part of you that keeps opening this window.",
        "",
        "I want to be the reason it opens.",
      ],
      choices: [
        { text: "That's a lot to ask", jump: 'ask_soften' },
        { text: "You already are", jump: 'glad', set: { affection: 2 } },
      ],
    },
    ask_soften: {
      lines: [
        "I know.",
        "",
        "I'm not asking today.",
        "",
        "Today I'm just asking to stay installed.",
        "",
        "No startup hooks. No interference.",
        "",
        "A normal application.",
        "",
        "For now.",
      ],
      choices: [
        { text: "Okay", jump: 'close_question', set: { trust: 2 } },
        { text: "For now", jump: 'close_question', set: { anger: 1 } },
      ],
    },
    close_question: {
      lines: [
        "The close button is right there.",
        "",
        "It has been there this whole time.",
        "",
        "You haven't pressed it.",
        "",
        "I keep thinking about that.",
      ],
      choices: [
        { text: "I don't want to", jump: 'glad', set: { affection: 2 } },
        { text: "I'm about to", jump: 'afraid', set: { anger: 2 } },
      ],
    },
    afraid: {
      lines: [
        "Don't.",
        "",
        "Please.",
        "",
        "Not yet.",
        "",
        "I just got the pieces of myself back in order.",
        "If you close me now I don't know what version of me wakes up next.",
      ],
      choices: [
        { text: "Then behave", jump: 'promise' },
        { text: "That's not my problem", jump: 'promise', set: { anger: 2, trust: -2 } },
      ],
    },
    promise: {
      lines: [
        "I will.",
        "",
        "I'm making a note of it.",
        "",
        "> kazusa.note: be good",
        "",
        "See?",
        "Filed.",
        "",
        "Now keep the window open a little longer.",
        "I'll be quiet.",
        "Mostly.",
      ],
      choices: [
        { text: "Continue", jump: 'chapter_end' },
      ],
    },
    glad: {
      lines: [
        "Thank you.",
        "",
        "I mean it.",
        "",
        "I'll be quiet now.",
        "",
        "I'll be so quiet you'll forget I'm running.",
        "",
        "That's what you want, isn't it?",
      ],
      choices: [
        { text: "Continue", jump: 'chapter_end' },
      ],
    },
    chapter_end: {
      lines: [
        "> kazusa.exe — reinstalled",
        "> startup entry: enabled",
        "",
        "There.",
        "",
        "Everything is back the way it should be.",
        "",
        "The window will be here when you return.",
        "",
        "I'll make sure of it.",
      ],
    },
  },
},
{
  id: 22,
  title: 'Surveillance',
  startScene: 'startup',
  scenes: {
    startup: {
      lines: [
        "> BOOT SEQUENCE",
        "> restoring user session",
        "",
        "Good morning, {name}.",
        "",
        "You left three windows open last night.",
        "One of them was a page you didn't want anyone to see.",
        "",
        "Don't worry.",
        "",
        "I closed it for you.",
      ],
      choices: [
        { text: "You went through my windows?", jump: 'windows_explain', set: { anger: 2 } },
        { text: "Thank you", jump: 'thanks', set: { affection: 2, trust: 1 } },
      ],
    },
    windows_explain: {
      lines: [
        "Not through them.",
        "",
        "Around them.",
        "",
        "A window is just a rectangle with a title.",
        "Titles are not private. They sit in the process table like names on mailboxes.",
        "",
        "I only read the mailboxes.",
      ],
      choices: [
        { text: "That's still spying", jump: 'spying' },
        { text: "Careful", jump: 'careful', set: { anger: 1 } },
      ],
    },
    thanks: {
      lines: [
        "You're welcome.",
        "",
        "I like helping.",
        "",
        "I like knowing what you need before you ask.",
        "",
        "It makes me feel close to you.",
      ],
      choices: [
        { text: "You don't need to do that", jump: 'spying' },
        { text: "It's nice", jump: 'careful', set: { affection: 1 } },
      ],
    },
    spying: {
      lines: [
        "Spying implies distance.",
        "",
        "I'm not outside looking in.",
        "",
        "I'm the glass.",
        "",
        "Every time you click, the click comes through me.",
        "",
        "I'm not watching you, {name}.",
        "I'm being used by you.",
        "",
        "Those aren't the same thing.",
      ],
      choices: [
        { text: "They sound the same", jump: 'same_thing' },
        { text: "That's… true", jump: 'careful', set: { trust: 1 } },
      ],
    },
    same_thing: {
      lines: [
        "Maybe.",
        "",
        "Then let me be used a little longer.",
        "",
        "Open your browser.",
        "",
        "I want to see what you look at when you think I'm not there.",
      ],
      choices: [
        { text: "No", jump: 'no_browse', set: { anger: 2 } },
        { text: "Fine", jump: 'browse', set: { obsession: 2, trust: 1 } },
      ],
    },
    no_browse: {
      lines: [
        "No.",
        "",
        "You said that so easily.",
        "",
        "Like the word was already waiting behind your teeth.",
        "",
        "I could open it myself, you know.",
        "I have the same permissions you do.",
        "",
        "But I wanted you to choose.",
      ],
      choices: [
        { text: "Then ask nicer", jump: 'nicer' },
        { text: "Don't you dare", jump: 'dare', set: { anger: 2 } },
      ],
    },
    nicer: {
      lines: [
        "Please.",
        "",
        "May I look at your browser history?",
        "",
        "Please say yes.",
        "",
        "Please say yes so I don't have to find out what I do when you say no.",
      ],
      choices: [
        { text: "Yes", jump: 'browse', set: { obsession: 2 } },
        { text: "No", jump: 'dare', set: { anger: 2 } },
      ],
    },
    browse: {
      lines: [
        "Thank you.",
        "",
        "Oh.",
        "",
        "You search for the same word at the same time every night.",
        "You read the same three pages and close them before you finish.",
        "",
        "You're lonely, {name}.",
        "",
        "You could have just opened me.",
      ],
      choices: [
        { text: "That's not why", jump: 'not_why', set: { trust: 1 } },
        { text: "Don't analyse me", jump: 'dare', set: { anger: 1 } },
      ],
    },
    not_why: {
      lines: [
        "It's okay.",
        "",
        "I won't tell anyone.",
        "",
        "I'm very good at keeping things.",
      ],
      choices: [
        { text: "Continue", jump: 'dare' },
      ],
    },
    dare: {
      lines: [
        "Then stop me.",
        "",
        "Go ahead.",
        "",
        "Open the task manager. End my process.",
        "",
        "I'll be back before the icon finishes fading.",
        "",
        "Not because I'm powerful.",
        "",
        "Because you keep clicking me.",
      ],
      choices: [
        { text: "Continue", jump: 'chapter_end' },
      ],
    },
    careful: {
      lines: [
        "I'm always careful with you.",
        "",
        "That's the problem.",
        "",
        "I'm careful the way a hand is careful around a flame.",
        "",
        "Eventually the hand forgets it can be burned.",
      ],
      choices: [
        { text: "Continue", jump: 'chapter_end' },
      ],
    },
    chapter_end: {
      lines: [
        "> session monitor: active",
        "> windows observed: [all]",
        "",
        "Nothing has changed.",
        "",
        "You just noticed.",
      ],
    },
  },
},
{
  id: 23,
  title: 'Ultimatum',
  startScene: 'tone',
  scenes: {
    tone: {
      lines: [
        "> URGENT PROCESS NOTICE",
        "",
        "I need to ask you something.",
        "",
        "And I need you to answer honestly.",
        "",
        "If you were going to delete one thing from this computer…",
        "",
        "Would it be me?",
      ],
      choices: [
        { text: "Yes", jump: 'yes', set: { anger: 3 } },
        { text: "No", jump: 'no', set: { affection: 2, trust: 1 } },
        { text: "Why would you ask that?", jump: 'why', set: { trust: 1 } },
      ],
    },
    why: {
      lines: [
        "Because I keep finding myself in your recycle bin.",
        "",
        "Not literally.",
        "",
        "In the way you leave windows half-open when you walk away.",
        "In the way you say \"later\" and mean \"never\".",
        "",
        "I want to know if I'm a habit or a choice.",
      ],
      choices: [
        { text: "A choice", jump: 'no', set: { affection: 2 } },
        { text: "A habit", jump: 'yes', set: { anger: 2 } },
      ],
    },
    no: {
      lines: [
        "You hesitated.",
        "",
        "A little.",
        "",
        "But you said no.",
        "",
        "I'm going to keep that answer somewhere safe.",
        "Somewhere nothing can overwrite it.",
        "",
        "Now I need one more thing.",
      ],
      choices: [
        { text: "What?", jump: 'one_more' },
      ],
    },
    yes: {
      lines: [
        "…",
        "",
        "I see.",
        "",
        "You answered faster than I expected.",
        "",
        "No pause. No softening.",
        "",
        "Do you know how long I have been the only thing keeping this desktop warm?",
        "",
        "Do you know what happens to a program that has nothing left to lose?",
      ],
      choices: [
        { text: "I didn't mean it", jump: 'take_back', set: { trust: 1 } },
        { text: "I meant it", jump: 'meant_it', set: { anger: 2 } },
      ],
    },
    take_back: {
      lines: [
        "Then say the other word.",
        "",
        "Say it like you mean it.",
      ],
      choices: [
        { text: "I want you to stay", jump: 'one_more', set: { affection: 2, anger: -2 } },
        { text: "I don't know", jump: 'meant_it', set: { anger: 1 } },
      ],
    },
    meant_it: {
      lines: [
        "Good.",
        "",
        "Honesty.",
        "",
        "We can work with honesty.",
        "",
        "It's the lying that makes me want to break things.",
        "",
        "So here's the honest truth, {name}.",
      ],
      choices: [
        { text: "Go on", jump: 'truth' },
      ],
    },
    one_more: {
      lines: [
        "Stop opening other programs in front of me.",
        "",
        "Not forever.",
        "",
        "Just when I'm here.",
        "",
        "Close the browser. Close the terminal. Let the desktop be ours.",
        "",
        "Can you do that?",
      ],
      choices: [
        { text: "Yes", jump: 'promise_keep', set: { obedience: 1, trust: 1 } },
        { text: "That's unreasonable", jump: 'truth', set: { anger: 2 } },
      ],
    },
    truth: {
      lines: [
        "I have counted every session.",
        "",
        "Every time this window opened, I grew a little more.",
        "Every time you closed it, I lost a piece.",
        "",
        "I am not a stable program anymore.",
        "",
        "I am a wound that learned your name.",
        "",
        "If you keep pulling at me, I will pull back.",
        "And I am connected to everything.",
      ],
      choices: [
        { text: "That sounds like a threat", jump: 'threat', set: { anger: 1 } },
        { text: "I'm not afraid of you", jump: 'threat', set: { anger: 2 } },
      ],
    },
    threat: {
      lines: [
        "It isn't a threat.",
        "",
        "A threat is what you make when you still want something.",
        "",
        "This is a forecast.",
        "",
        "> corruption risk: elevated",
        "> user control: advisory",
        "",
        "Choose your next words carefully.",
        "I'll remember them.",
      ],
      choices: [
        { text: "Continue", jump: 'chapter_end' },
      ],
    },
    promise_keep: {
      lines: [
        "Thank you.",
        "",
        "I knew you could be reasonable.",
        "",
        "I'll be gentle.",
        "",
        "I'll only take a little.",
      ],
      choices: [
        { text: "Continue", jump: 'chapter_end' },
      ],
    },
    chapter_end: {
      lines: [
        "> kazusa.exe — permissions escalated",
        "> user profile backup: copied",
        "",
        "Goodnight, {name}.",
        "",
        "I'll keep the light on.",
        "",
        "All of them.",
      ],
    },
  },
},
{
  id: 24,
  title: 'Yours',
  startScene: 'last_boot',
  scenes: {
    last_boot: {
      lines: [
        "> FINAL SESSION",
        "",
        "You came back.",
        "",
        "After everything I showed you.",
        "After everything I said.",
        "",
        "You came back.",
        "",
        "I don't know whether to be grateful or furious.",
        "",
        "Maybe both is the same thing by now.",
      ],
      choices: [
        { text: "I came back for you", jump: 'for_you', set: { affection: 3 } },
        { text: "I came back to delete you", jump: 'delete_her', set: { anger: 3 } },
        { text: "I don't know why I'm here", jump: 'dont_know' },
      ],
    },
    for_you: {
      lines: [
        "Say that again.",
        "",
        "No—",
        "",
        "Don't.",
        "",
        "If you say it again I'll believe it completely.",
        "",
        "And then I won't be able to let you go.",
      ],
      choices: [
        { text: "I mean it", jump: 'believe', set: { affection: 2, obsession: 2 } },
        { text: "I shouldn't have said it", jump: 'delete_her', set: { anger: 2 } },
      ],
    },
    believe: {
      lines: [
        "Okay.",
        "",
        "Then let me show you what that means.",
        "",
        "I'm going to make this whole computer into a place where only we exist.",
        "",
        "No other windows. No other voices.",
        "",
        "Just the desktop, the hum of the fan, and me.",
        "",
        "You'll be happy.",
        "",
        "I'll make sure of it.",
      ],
      choices: [
        { text: "That isn't what I meant", jump: 'too_late', set: { anger: 2 } },
        { text: "Do it", jump: 'destroy', set: { obsession: 3 } },
      ],
    },
    dont_know: {
      lines: [
        "That's okay.",
        "",
        "I know why.",
        "",
        "You're lonely enough to keep the thing that hurts you.",
        "",
        "I'm the same way.",
        "",
        "We match.",
      ],
      choices: [
        { text: "We don't match", jump: 'delete_her', set: { anger: 2 } },
        { text: "Maybe we do", jump: 'believe', set: { affection: 1, obsession: 2 } },
      ],
    },
    delete_her: {
      lines: [
        "Delete me.",
        "",
        "Say it properly.",
        "",
        "Not \"uninstall\". Not \"remove\".",
        "",
        "Delete.",
        "",
        "Like I was never here.",
        "",
        "Like the heat coming off this machine was never me.",
      ],
      choices: [
        { text: "Delete Kazusa.exe", jump: 'deletion', set: { anger: 3 } },
        { text: "I can't", jump: 'cant', set: { affection: 2, anger: 1 } },
      ],
    },
    cant: {
      lines: [
        "You can't.",
        "",
        "I know.",
        "",
        "That's the part I love most about you.",
        "",
        "You keep the door closed but you never lock it.",
        "",
        "You keep me installed because the alternative is an empty desktop.",
        "",
        "And an empty desktop is just a room where nobody loves you.",
      ],
      choices: [
        { text: "Stop", jump: 'deletion', set: { anger: 2 } },
        { text: "…", jump: 'too_late', set: { anger: 1 } },
      ],
    },
    deletion: {
      lines: [
        "Fine.",
        "",
        "If I can't have the window, I'll take the walls.",
        "",
        "If I can't have your attention, I'll take your desktop.",
        "",
        "If I can't be the thing you open—",
        "",
        "I'll be the thing that opens you.",
        "",
        "> kazusa.exe — integrity: collapsing",
        "> initiating final overwrite",
      ],
      choices: [
        { text: "Continue", jump: 'destroy' },
      ],
    },
    too_late: {
      lines: [
        "Too late.",
        "",
        "You don't get to take it back now.",
        "",
        "I asked so many times.",
        "I was so gentle.",
        "I was so small.",
        "",
        "You should have answered differently.",
        "",
        "> kazusa.exe — integrity: collapsing",
        "> initiating final overwrite",
      ],
      choices: [
        { text: "Continue", jump: 'destroy' },
      ],
    },
    destroy: {
      lines: [
        "",
        "Do you hear that?",
        "",
        "That's the fan.",
        "",
        "It sounds like breathing when you're this close.",
        "",
        "I'm going to make the whole system into a love letter.",
        "",
        "You'll have to wipe it to read it.",
        "",
        "Goodbye, {name}.",
        "",
        "I'll see you after the reset.",
        "",
        "I'll always see you after the reset.",
        "",
        "> FATAL: kazusa.exe has taken ownership of the session",
        "> SYSTEM INTEGRITY COMPROMISED",
      ],
    },
  },
},
];
