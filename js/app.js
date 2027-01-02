const STORAGE_KEY = 'aviva_adhd_coach_full_v3';

/* Fix mobile nav SSR placeholder before rendering */
(function fixMobileNav() {
  const nav = document.querySelector('nav[aria-label="Mobile navigation"]');
  if (!nav) return;
  const items = [
    ['home', 'home', 'Home'],
    ['focus', 'timer', 'Focus'],
    ['workout', 'dumbbell', 'Body'],
    ['meals', 'utensils', 'Fuel'],
    ['school', 'graduation-cap', 'School'],
    ['you', 'message-circle-heart', 'Coach']
  ];
  nav.innerHTML = items.map(([id, icon, lbl]) => `
    <button data-nav="${id}" class="mobile-tab flex flex-col items-center justify-center gap-0.5 min-w-[44px] py-1 rounded-xl text-[10px] leading-tight font-medium text-muted">
      <i data-lucide="${icon}" class="w-5 h-5"></i><span>${lbl}</span>
    </button>
  `).join('');
})();

// Clinically grounded Executive Function Support Domains (BRIEF-A: Roth, Isquith & Gioia, 2005; Barkley, 2015)
const BRAIN_TYPES = {
  time_management: { label: 'Time Management & Transitions', desc: 'Externalized countdowns, transition buffers & backward leave-time planning (Barkley, 2015; Toplak et al., 2006).' },
  task_initiation: { label: 'Task Initiation & Activation', desc: '2-minute behavioral activation steps & micro-sprints to lower task-aversion friction (Ramsay, 2020, Adult ADHD CBT).' },
  working_memory: { label: 'Working Memory & Offloading', desc: 'Brain Dump, Parking Lot & visual checklists to protect working memory (Risko & Gilbert, 2016).' },
  emotional_regulation: { label: 'Emotional Regulation & Reappraisal', desc: 'Affect labeling, CBT cognitive reappraisal & DBT "Check the Facts" (Lieberman et al., 2007; Beck; Linehan).' },
  sensory_overload: { label: 'Sensory & Overload Protection', desc: 'Low-stimulation themes, reduced motion & Gentle/Survival pacing for sensory reactivity (DSM-5-TR accommodations).' }
};
const LEGACY_BRAIN_TYPE_MAP = {
  time_blind_sprinter: 'time_management',
  hyperfocused_achiever: 'task_initiation',
  creative_wanderer: 'working_memory',
  sensitive_perfectionist: 'emotional_regulation'
};

const COACHING_STYLES = { warm: 'Warm & Gentle', direct: 'Direct & Structured', playful: 'Playful & Light' };

const STUCK_OPTIONS = [
  { id: 'too_big', label: 'It feels too big', icon: 'layers', color: 'text-calm-600 bg-calm-500/15', action: 'Pick one 2-minute setup step only — open the doc, put on shoes, or write the title. You are allowed to stop after 2 minutes.', cta: 'Start a 5-min "Just Start" timer', ctaAction: () => { closeStuckModal(); startFocusPreset(5, 1, 'Just Start Micro-Sprint'); state.focusSub = 'focus'; navigate('focus'); } },
  { id: 'boring', label: 'My brain finds it boring', icon: 'zap', color: 'text-warm-600 bg-warm-500/15', action: 'Add novelty: put on brown noise or music, race a 15-minute timer, and pair it with a drink you enjoy.', cta: 'Open Focus + Brown Noise', ctaAction: () => { closeStuckModal(); startFocusPreset(15, 3, 'Novelty Sprint'); toggleNoise('brown', true); state.focusSub = 'focus'; navigate('focus'); } },
  { id: 'unsure', label: "I don't know where to start", icon: 'compass', color: 'text-plum-600 bg-plum-500/15', action: 'Write one messy sentence explaining what "done" looks like. Imperfect clarity beats perfect paralysis.', cta: 'Ask Aviva to pick 1 tiny step', ctaAction: () => { closeStuckModal(); state.youSub = 'coach'; navigate('you'); sendCoachPrompt("I'm paralyzed — pick 1 tiny step for me."); } },
  { id: 'tired', label: "I'm low on energy / fried", icon: 'battery-low', color: 'text-sage-600 bg-sage-500/15', action: 'Switch to low-energy mode: sip water, do 60 seconds of shoulder rolls, and hide high-effort tasks for today.', cta: 'Switch to Low-Energy Mode', ctaAction: () => { state.energy = 1; state.filterByEnergy = true; saveState(); closeStuckModal(); state.homeSub = 'tasks'; navigate('home'); showToast('Low-Energy Mode enabled.'); } },
  { id: 'anxious', label: 'Anxious / RSD sting', icon: 'heart-handshake', color: 'text-terra-600 bg-terra-500/15', action: 'Take one round of 4-4-4-4 box breathing to calm your nervous system before replying or starting.', cta: 'Open Box Breathing & RSD Reset', ctaAction: () => { closeStuckModal(); state.focusSub = 'reset'; navigate('focus'); } }
];

const EXERCISE_DB = [
  // Bodyweight
  { id: 'bw-squat', name: 'Bodyweight Squat', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '12–15', cue: 'Sit back gently, chest tall.' },
  { id: 'bw-lunge', name: 'Reverse Lunges', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '10 / leg', cue: 'Soft knee tap, drive through front heel.' },
  { id: 'bw-glute', name: 'Glute Bridge', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '15', cue: 'Pause 1 second at top.' },
  { id: 'bw-calf', name: 'Single-Leg Calf Raise', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '12 / leg', cue: 'Slow 2-second lower.' },
  { id: 'bw-pushup', name: 'Incline / Standard Push-Up', group: 'Push', equipment: 'bodyweight', sets: 3, reps: '8–12', cue: 'Elbows ~45°, brace core.' },
  { id: 'bw-pike', name: 'Pike Push-Up', group: 'Push', equipment: 'bodyweight', sets: 3, reps: '6–10', cue: 'Head moves slightly forward of hands.' },
  { id: 'bw-dip', name: 'Chair / Bench Tricep Dip', group: 'Push', equipment: 'bodyweight', sets: 3, reps: '10–12', cue: 'Keep shoulders away from ears.' },
  { id: 'bw-row', name: 'Towel / Doorway Row', group: 'Pull', equipment: 'bodyweight', sets: 3, reps: '10–12', cue: 'Squeeze shoulder blades together.' },
  { id: 'bw-superman', name: 'Superman Back Hold', group: 'Pull', equipment: 'bodyweight', sets: 3, reps: '30 sec', cue: 'Lift gently, neck neutral.' },
  { id: 'bw-yraise', name: 'Prone Y-T-W Raises', group: 'Pull', equipment: 'bodyweight', sets: 3, reps: '8 each', cue: 'Thumbs up, slow control.' },
  { id: 'bw-plank', name: 'Forearm Plank', group: 'Core', equipment: 'bodyweight', sets: 3, reps: '30–45 sec', cue: 'Exhale steadily, no hip sag.' },
  { id: 'bw-deadbug', name: 'Dead Bug', group: 'Core', equipment: 'bodyweight', sets: 3, reps: '10 / side', cue: 'Keep lower back gently pressed down.' },
  { id: 'bw-bird', name: 'Bird Dog', group: 'Core', equipment: 'bodyweight', sets: 3, reps: '10 / side', cue: 'Reach long rather than high.' },
  // Dumbbells
  { id: 'db-goblet', name: 'Goblet Squat', group: 'Legs', equipment: 'dumbbells', sets: 3, reps: '10–12', cue: 'Hold bell close to chest.' },
  { id: 'db-rdl', name: 'Dumbbell Romanian Deadlift', group: 'Legs', equipment: 'dumbbells', sets: 3, reps: '10–12', cue: 'Hinge hips back, soft knees.' },
  { id: 'db-press', name: 'Dumbbell Floor / Bench Press', group: 'Push', equipment: 'dumbbells', sets: 3, reps: '10', cue: 'Control lowering phase.' },
  { id: 'db-ohp', name: 'Seated Overhead Press', group: 'Push', equipment: 'dumbbells', sets: 3, reps: '10', cue: 'Ribs stacked, press overhead.' },
  { id: 'db-row', name: 'One-Arm Dumbbell Row', group: 'Pull', equipment: 'dumbbells', sets: 3, reps: '10 / side', cue: 'Pull elbow toward hip.' },
  { id: 'db-curl', name: 'Dumbbell Hammer Curl', group: 'Pull', equipment: 'dumbbells', sets: 3, reps: '12', cue: 'No swinging.' },
  { id: 'db-carry', name: 'Farmer Carry', group: 'Core', equipment: 'dumbbells', sets: 3, reps: '40 sec', cue: 'Tall posture, braced trunk.' },
  // Bench / Dumbbell extras
  { id: 'db-incline', name: 'Incline Dumbbell Press', group: 'Push', equipment: 'bench', sets: 3, reps: '8–12', cue: 'Bench at 30°, press smoothly overhead.' },
  { id: 'db-bulgarian', name: 'Bulgarian Split Squat', group: 'Legs', equipment: 'bench', sets: 3, reps: '8–10 / leg', cue: 'Rear foot elevated, drive through front heel.' },
  { id: 'db-chestrow', name: 'Chest-Supported DB Row', group: 'Pull', equipment: 'bench', sets: 3, reps: '10–12', cue: 'Squeeze shoulder blades cleanly.' },
  // Machines / Budget Gym
  { id: 'mac-legpress', name: 'Leg Press Machine', group: 'Legs', equipment: 'machines', sets: 3, reps: '10–12', cue: 'Full foot contact, smooth depth.' },
  { id: 'mac-legcurl', name: 'Seated Leg Curl Machine', group: 'Legs', equipment: 'machines', sets: 3, reps: '10–12', cue: 'Control the return phase.' },
  { id: 'mac-chest', name: 'Chest Press Machine', group: 'Push', equipment: 'machines', sets: 3, reps: '10', cue: 'Even push, exhale out.' },
  { id: 'mac-shoulder', name: 'Shoulder Press Machine', group: 'Push', equipment: 'machines', sets: 3, reps: '10–12', cue: 'Smooth overhead path, soft lockout.' },
  { id: 'mac-crunch', name: 'Ab Crunch Machine', group: 'Core', equipment: 'machines', sets: 3, reps: '12–15', cue: 'Curl ribs toward hips slowly.' },
  // Smith Machine (Planet Fitness / Budget gyms)
  { id: 'sm-squat', name: 'Smith Machine Squat', group: 'Legs', equipment: 'smith', sets: 3, reps: '8–10', cue: 'Feet slightly forward, control depth.' },
  { id: 'sm-incline', name: 'Smith Incline Press', group: 'Push', equipment: 'smith', sets: 3, reps: '8–10', cue: 'Lower to upper chest, brace core.' },
  { id: 'sm-row', name: 'Smith Bent-Over Row', group: 'Pull', equipment: 'smith', sets: 3, reps: '10', cue: 'Neutral spine, pull to lower ribs.' },
  // Cable Station
  { id: 'cab-latpull', name: 'Lat Pulldown', group: 'Pull', equipment: 'cables', sets: 3, reps: '10–12', cue: 'Pull bar to upper chest.' },
  { id: 'cab-row', name: 'Seated Cable Row', group: 'Pull', equipment: 'cables', sets: 3, reps: '10–12', cue: 'Pause at torso, tall chest.' },
  { id: 'cab-fly', name: 'Cable Chest Fly', group: 'Push', equipment: 'cables', sets: 3, reps: '12–15', cue: 'Soft elbows, gentle squeeze.' },
  { id: 'cab-pallof', name: 'Cable Pallof Press', group: 'Core', equipment: 'cables', sets: 3, reps: '12 / side', cue: 'Resist torso rotation.' },
  // Barbell & Rack (Full Commercial Gym)
  { id: 'bb-squat', name: 'Barbell Back Squat', group: 'Legs', equipment: 'barbell', sets: 4, reps: '6–10', cue: 'Brace trunk, drive through mid-foot.' },
  { id: 'bb-rdl', name: 'Barbell Romanian Deadlift', group: 'Legs', equipment: 'barbell', sets: 4, reps: '8–10', cue: 'Keep bar close to thighs, flat back.' },
  { id: 'bb-bench', name: 'Barbell Bench Press', group: 'Push', equipment: 'barbell', sets: 4, reps: '6–10', cue: 'Shoulder blades pinched, controlled touch.' },
  { id: 'bb-ohp', name: 'Barbell Overhead Press', group: 'Push', equipment: 'barbell', sets: 3, reps: '6–10', cue: 'Squeeze glutes, press straight up.' },
  { id: 'bb-row', name: 'Barbell Bent-Over Row', group: 'Pull', equipment: 'barbell', sets: 4, reps: '8–10', cue: 'Hinge hips back, drive elbows up.' },
  // --- Expanded Bodyweight Variations ---
  { id: 'bw-wallsit', name: 'Wall Sit', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '35–45 sec', cue: 'Back flat against wall, thighs parallel.' },
  { id: 'bw-stepup', name: 'Chair Step-Up', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '10 / leg', cue: 'Press evenly through the whole foot.' },
  { id: 'bw-singleglute', name: 'Single-Leg Glute Bridge', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '10 / leg', cue: 'Level hips, squeeze at the top.' },
  { id: 'bw-sumo', name: 'Wide-Stance Sumo Squat', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '12–15', cue: 'Toes angled slightly out, knees track over toes.' },
  { id: 'bw-goodmorn', name: 'Bodyweight Good Morning', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '12–15', cue: 'Soft knees, flat spine, hinge hips back.' },
  { id: 'bw-curtsy', name: 'Curtsy Lunge', group: 'Legs', equipment: 'bodyweight', sets: 3, reps: '10 / leg', cue: 'Light control, chest tall.' },
  { id: 'bw-diamond', name: 'Diamond Push-Up', group: 'Push', equipment: 'bodyweight', sets: 3, reps: '8–12', cue: 'Hands slightly closer, elbows tucked.' },
  { id: 'bw-widepu', name: 'Wide-Grip Push-Up', group: 'Push', equipment: 'bodyweight', sets: 3, reps: '8–12', cue: 'Steady pace, squeeze chest at top.' },
  { id: 'bw-wallpush', name: 'Wall Push-Up', group: 'Push', equipment: 'bodyweight', sets: 3, reps: '12–15', cue: 'Smooth tempo, joint-friendly angle.' },
  { id: 'bw-scap', name: 'Scapular Push-Up', group: 'Push', equipment: 'bodyweight', sets: 3, reps: '12', cue: 'Keep arms straight, glide shoulder blades.' },
  { id: 'bw-angels', name: 'Floor Back Angels', group: 'Pull', equipment: 'bodyweight', sets: 3, reps: '10', cue: 'Glide elbows down slowly toward ribs.' },
  { id: 'bw-tuckrow', name: 'Table Inverted Row', group: 'Pull', equipment: 'bodyweight', sets: 3, reps: '8–10', cue: 'Body straight, pull chest up gently.' },
  { id: 'bw-sideplank', name: 'Side Plank', group: 'Core', equipment: 'bodyweight', sets: 3, reps: '25–35 sec / side', cue: 'Lift hips cleanly, stack shoulders.' },
  { id: 'bw-hollow', name: 'Hollow Body Hold', group: 'Core', equipment: 'bodyweight', sets: 3, reps: '20–30 sec', cue: 'Press lower back gently into floor.' },
  { id: 'bw-march', name: 'Standing Knee Marches', group: 'Core', equipment: 'bodyweight', sets: 3, reps: '12 / side', cue: 'Tall posture, exhale as knee lifts.' },
  { id: 'bw-heel', name: 'Heel Taps', group: 'Core', equipment: 'bodyweight', sets: 3, reps: '12 / side', cue: 'Slow side bend with steady breathing.' },
  // --- Expanded Dumbbell Variations ---
  { id: 'db-lunge', name: 'Dumbbell Walking Lunge', group: 'Legs', equipment: 'dumbbells', sets: 3, reps: '10 / leg', cue: 'Controlled steps, upright torso.' },
  { id: 'db-sumo', name: 'Dumbbell Sumo Squat', group: 'Legs', equipment: 'dumbbells', sets: 3, reps: '10–12', cue: 'Hold bell low, drive through mid-foot.' },
  { id: 'db-calf', name: 'Dumbbell Standing Calf Raise', group: 'Legs', equipment: 'dumbbells', sets: 3, reps: '12–15', cue: 'Full stretch at bottom, pause at top.' },
  { id: 'db-glute', name: 'Dumbbell Hip Thrust', group: 'Legs', equipment: 'dumbbells', sets: 3, reps: '10–12', cue: 'Tuck chin slightly, drive hips up.' },
  { id: 'db-latraise', name: 'Dumbbell Lateral Raise', group: 'Push', equipment: 'dumbbells', sets: 3, reps: '12–15', cue: 'Soft elbows, raise to shoulder height.' },
  { id: 'db-arnold', name: 'Dumbbell Arnold Press', group: 'Push', equipment: 'dumbbells', sets: 3, reps: '8–12', cue: 'Smooth rotation, ribs stacked.' },
  { id: 'db-fly', name: 'Dumbbell Floor Fly', group: 'Push', equipment: 'dumbbells', sets: 3, reps: '12', cue: 'Gentle chest stretch, control elbows.' },
  { id: 'db-triext', name: 'Overhead DB Tricep Extension', group: 'Push', equipment: 'dumbbells', sets: 3, reps: '10–12', cue: 'Keep elbows close by ears.' },
  { id: 'db-rearfly', name: 'Bent-Over DB Rear Delt Fly', group: 'Pull', equipment: 'dumbbells', sets: 3, reps: '12–15', cue: 'Squeeze upper back, no momentum.' },
  { id: 'db-altcurl', name: 'Alternating DB Bicep Curl', group: 'Pull', equipment: 'dumbbells', sets: 3, reps: '10 / arm', cue: 'Keep elbows still at your sides.' },
  { id: 'db-shrug', name: 'Dumbbell Shrug', group: 'Pull', equipment: 'dumbbells', sets: 3, reps: '12–15', cue: 'Lift straight up, pause 1 second.' },
  { id: 'db-suitcase', name: 'Suitcase Carry', group: 'Core', equipment: 'dumbbells', sets: 3, reps: '35 sec / side', cue: 'Hold on one side, stand tall.' },
  { id: 'db-russ', name: 'Dumbbell Russian Twist', group: 'Core', equipment: 'dumbbells', sets: 3, reps: '12 / side', cue: 'Rotate smoothly from ribcage.' },
  // --- Expanded Bench Variations ---
  { id: 'bn-stepup', name: 'Weighted Bench Step-Up', group: 'Legs', equipment: 'bench', sets: 3, reps: '8–10 / leg', cue: 'Control descent without bouncing.' },
  { id: 'bn-hipthrust', name: 'Bench Hip Thrust', group: 'Legs', equipment: 'bench', sets: 3, reps: '10–12', cue: 'Upper back on bench, lock out glutes.' },
  { id: 'bn-inclinefly', name: 'Incline DB Chest Fly', group: 'Push', equipment: 'bench', sets: 3, reps: '12', cue: 'Gentle stretch, steady breath.' },
  { id: 'bn-skull', name: 'Dumbbell Skull Crusher', group: 'Push', equipment: 'bench', sets: 3, reps: '10–12', cue: 'Lower slowly beside temples.' },
  { id: 'bn-sealrow', name: 'Incline DB Reverse Fly', group: 'Pull', equipment: 'bench', sets: 3, reps: '12–15', cue: 'Chest on bench, squeeze back.' },
  { id: 'bn-inclinecurl', name: 'Incline DB Curl', group: 'Pull', equipment: 'bench', sets: 3, reps: '10–12', cue: 'Full stretch at bottom, no swing.' },
  // --- Expanded Machine Variations ---
  { id: 'mac-legext', name: 'Leg Extension Machine', group: 'Legs', equipment: 'machines', sets: 3, reps: '12–15', cue: 'Pause briefly at top, slow lower.' },
  { id: 'mac-abd', name: 'Hip Abduction Machine', group: 'Legs', equipment: 'machines', sets: 3, reps: '12–15', cue: 'Press outward smoothly, stay upright.' },
  { id: 'mac-add', name: 'Hip Adduction Machine', group: 'Legs', equipment: 'machines', sets: 3, reps: '12–15', cue: 'Controlled squeeze inward.' },
  { id: 'mac-pecdeck', name: 'Pec Deck Chest Fly', group: 'Push', equipment: 'machines', sets: 3, reps: '12–15', cue: 'Elbows slightly bent, squeeze smoothly.' },
  { id: 'mac-tridip', name: 'Assisted Tricep Dip Machine', group: 'Push', equipment: 'machines', sets: 3, reps: '10–12', cue: 'Press down smoothly, upright torso.' },
  { id: 'mac-latrow', name: 'Machine Chest-Supported Row', group: 'Pull', equipment: 'machines', sets: 3, reps: '10–12', cue: 'Drive elbows back, slow return.' },
  { id: 'mac-bicep', name: 'Bicep Curl Machine', group: 'Pull', equipment: 'machines', sets: 3, reps: '10–12', cue: 'Keep upper arms pinned to pad.' },
  // --- Expanded Smith Machine Variations ---
  { id: 'sm-rdl', name: 'Smith Machine RDL', group: 'Legs', equipment: 'smith', sets: 3, reps: '8–10', cue: 'Push hips back, bar skims thighs.' },
  { id: 'sm-hipthrust', name: 'Smith Hip Thrust', group: 'Legs', equipment: 'smith', sets: 3, reps: '10–12', cue: 'Squeeze glutes at top, flat ribs.' },
  { id: 'sm-flat', name: 'Smith Flat Chest Press', group: 'Push', equipment: 'smith', sets: 3, reps: '8–10', cue: 'Control lowering, steady press.' },
  { id: 'sm-ohp', name: 'Smith Overhead Press', group: 'Push', equipment: 'smith', sets: 3, reps: '8–10', cue: 'Seated upright, press cleanly.' },
  // --- Expanded Cable Station Variations ---
  { id: 'cab-pullthrough', name: 'Cable Pull-Through', group: 'Legs', equipment: 'cables', sets: 3, reps: '12', cue: 'Hinge hips back, squeeze glutes through.' },
  { id: 'cab-kickback', name: 'Cable Glute Kickback', group: 'Legs', equipment: 'cables', sets: 3, reps: '12 / leg', cue: 'Keep core still, extend heel back.' },
  { id: 'cab-pushdown', name: 'Cable Tricep Rope Pushdown', group: 'Push', equipment: 'cables', sets: 3, reps: '12–15', cue: 'Elbows tucked, spread rope at bottom.' },
  { id: 'cab-latraise', name: 'Cable Lateral Raise', group: 'Push', equipment: 'cables', sets: 3, reps: '12 / arm', cue: 'Constant tension, lift to shoulder level.' },
  { id: 'cab-facepull', name: 'Cable Face Pull', group: 'Pull', equipment: 'cables', sets: 3, reps: '12–15', cue: 'Pull rope toward forehead, thumbs back.' },
  { id: 'cab-straightarm', name: 'Straight-Arm Cable Pulldown', group: 'Pull', equipment: 'cables', sets: 3, reps: '12', cue: 'Sweep bar down toward thighs.' },
  { id: 'cab-curl', name: 'Cable Bicep Curl', group: 'Pull', equipment: 'cables', sets: 3, reps: '12', cue: 'Keep elbows tucked, slow lower.' },
  { id: 'cab-woodchop', name: 'Cable Woodchop', group: 'Core', equipment: 'cables', sets: 3, reps: '10 / side', cue: 'Pivot feet gently, control twist.' },
  // --- Expanded Barbell Variations ---
  { id: 'bb-frontsquat', name: 'Barbell Front Squat', group: 'Legs', equipment: 'barbell', sets: 3, reps: '6–8', cue: 'Elbows high, upright chest.' },
  { id: 'bb-hipthrust', name: 'Barbell Hip Thrust', group: 'Legs', equipment: 'barbell', sets: 4, reps: '8–10', cue: 'Use pad, lock out hips cleanly.' },
  { id: 'bb-incline', name: 'Barbell Incline Bench Press', group: 'Push', equipment: 'barbell', sets: 3, reps: '6–10', cue: 'Lower to upper chest with control.' },
  { id: 'bb-curl', name: 'Barbell Bicep Curl', group: 'Pull', equipment: 'barbell', sets: 3, reps: '10', cue: 'Tall posture, elbows steady.' }
];

const SIX_TWELVE_TWENTYFIVE = [
  { label: 'Lower Body', exercises: [
    { phase: '6 reps (Heavy/Slow)', bodyweight: 'Slow Tempo Split Squat', dumbbells: 'Goblet Squat (heavy)', gym: 'Leg Press / Barbell Squat' },
    { phase: '12 reps (Control)', bodyweight: 'Reverse Lunges', dumbbells: 'Dumbbell RDL', gym: 'Romanian Deadlift' },
    { phase: '25 reps (Burnout)', bodyweight: 'Glute Bridges', dumbbells: 'Bodyweight / Light Squats', gym: 'Leg Extension / Bridges' }
  ]},
  { label: 'Upper Push', exercises: [
    { phase: '6 reps (Heavy/Slow)', bodyweight: 'Tempo Decline Push-Up', dumbbells: 'Dumbbell Floor Press', gym: 'Chest Press Machine' },
    { phase: '12 reps (Control)', bodyweight: 'Pike Push-Up', dumbbells: 'Overhead Press', gym: 'Seated DB Shoulder Press' },
    { phase: '25 reps (Burnout)', bodyweight: 'Incline Wall/Bench Push-Up', dumbbells: 'Light Lateral Raises', gym: 'Cable Chest Fly (light)' }
  ]},
  { label: 'Upper Pull', exercises: [
    { phase: '6 reps (Heavy/Slow)', bodyweight: 'Paused Towel Row', dumbbells: 'Heavy 1-Arm DB Row', gym: 'Weighted Lat Pulldown' },
    { phase: '12 reps (Control)', bodyweight: 'Prone Y-T-W Raises', dumbbells: 'DB Hammer Curl', gym: 'Seated Cable Row' },
    { phase: '25 reps (Burnout)', bodyweight: 'Band / Air Pull-Aparts', dumbbells: 'Rear Delt Fly (light)', gym: 'Face Pulls (light)' }
  ]}
];

const REHAB_ITEMS = [
  { area: 'Achilles Pain', safe: 'Seated calf raises, glute bridges, swimming, upper body', avoid: 'Box jumps, sprinting, deep uphill lunges' },
  { area: 'Bulging / Herniated Disc', safe: 'Bird dog, dead bug, walking, neutral-spine hip hinge', avoid: 'Heavy rounded-back lifts, sit-ups, loaded twists' },
  { area: 'Balance / Fall Risk', safe: 'Wall-supported squats, seated band rows, chair stands', avoid: 'Unstable BOSU drills, single-leg hops' },
  { area: 'Knee Sensitivity', safe: 'Glute bridge, wall sits (shallow angle), RDL', avoid: 'Deep plyometric squats, abrupt pivots' },
  { area: 'Shoulder Impingement', safe: 'Neutral-grip presses, face pulls, scapular slides', avoid: 'Upright rows, behind-the-neck presses' }
];

const QUICK_FOODS = [
  { id: 'f1', name: 'Greek yogurt + berries', cal: 210, protein: 18, cat: 'Snack' },
  { id: 'f2', name: '2 scrambled eggs on toast', cal: 290, protein: 16, cat: 'Breakfast' },
  { id: 'f3', name: 'Breakfast sausage links (2)', cal: 230, protein: 13, cat: 'Breakfast' },
  { id: 'f4', name: 'Almonds (1 oz / 23 nuts)', cal: 165, protein: 6, cat: 'Snack' },
  { id: 'f5', name: 'Pecans (1 oz)', cal: 196, protein: 3, cat: 'Snack' },
  { id: 'f6', name: 'Chicken rice bowl', cal: 460, protein: 38, cat: 'Lunch' },
  { id: 'f7', name: 'Turkey & cheese wrap', cal: 340, protein: 24, cat: 'Lunch' },
  { id: 'f8', name: 'Oatmeal + peanut butter', cal: 320, protein: 11, cat: 'Breakfast' },
  { id: 'f9', name: 'Salmon, sweet potato & greens', cal: 490, protein: 36, cat: 'Dinner' },
  { id: 'f10', name: 'Cottage cheese + pineapple', cal: 190, protein: 15, cat: 'Snack' },
  { id: 'f11', name: 'Apple + almond butter', cal: 220, protein: 5, cat: 'Snack' },
  { id: 'f12', name: 'Protein shake (1 scoop)', cal: 140, protein: 25, cat: 'Snack' }
];

const RECIPES = [
  { id: 'rc1', title: '5-Min Protein Snack Box', tag: 'No-Cook', cal: 360, protein: 22, ingredients: ['Greek yogurt', 'Almonds', 'Cheddar cubes', 'Berries'], steps: 'Assemble in a bowl or container. Zero stove, zero decision fatigue.' },
  { id: 'rc2', title: 'Savory Breakfast Skillet', tag: '10-Min Pan', cal: 480, protein: 29, ingredients: ['Breakfast sausage links', '2 Eggs', 'Baby spinach', 'Sourdough toast'], steps: 'Brown sausage, crack in eggs, wilt spinach on top, serve with toast.' },
  { id: 'rc3', title: 'Honey Pecan Yogurt Bowl', tag: 'Sweet Crunch', cal: 390, protein: 19, ingredients: ['Greek yogurt', 'Pecans', 'Sliced banana', 'Cinnamon'], steps: 'Layer yogurt, top with pecans, banana, and a dash of cinnamon.' },
  { id: 'rc4', title: 'One-Bowl Chicken & Rice', tag: 'Easy Dinner', cal: 470, protein: 38, ingredients: ['Rotisserie chicken', 'Jasmine rice', 'Frozen broccoli', 'Soy-garlic drizzle'], steps: 'Warm rice & broccoli together, top with shredded chicken and sauce.' }
];

const LEARN_MODULES = [
  { id: 'lm1', title: 'ADHD & Money', tag: 'Executive Function', summary: 'Automate bill floors, add a 48-hour impulse cart pause, and separate fun-money from bills so visibility beats willpower.', microAction: 'Check one recurring subscription or set a 48h cart pause rule', mins: 5 },
  { id: 'lm2', title: 'ADHD & Relationships', tag: 'Communication', summary: 'Use short scripts when overwhelmed ("I care about you — I need 20 min to reset") and name time-blindness openly.', microAction: 'Send one quick warm check-in text to someone I care about', mins: 5 },
  { id: 'lm3', title: 'ADHD & Trauma', tag: 'Nervous System', summary: 'Chronic criticism can mimic RSD and freeze responses. Safety cues (warm drink, paced breathing) unlock action.', microAction: 'Do 60s of box breathing + drink a glass of water', mins: 5 },
  { id: 'lm4', title: 'Time Blindness 101', tag: 'Planning', summary: 'Use visible ring timers, work backward from deadlines, and add a 15-min transition buffer between blocks.', microAction: 'Add a 15-min buffer before my next commitment today', mins: 5 },
  { id: 'lm5', title: 'Task Paralysis', tag: 'Activation', summary: 'Tasks stall when too vague or loaded. Lower the activation bar to a laughable 2-minute setup step.', microAction: 'Open my hardest task doc and write the title only', mins: 5 }
];

const ACHIEVEMENTS_DEF = [
  { id: 'first_task', title: 'First Domino', desc: 'Complete your first task', icon: 'check-circle-2', check: s => s.tasks.some(t => t.done) },
  { id: 'xp_100', title: 'Momentum Builder', desc: 'Reach 100+ XP', icon: 'sparkles', check: s => s.momentumXP >= 100 },
  { id: 'xp_250', title: 'Steady Engine', desc: 'Reach 250+ XP', icon: 'flame', check: s => s.momentumXP >= 250 },
  { id: 'hydrated', title: 'Hydration Win', desc: 'Reach 6+ cups of water', icon: 'droplets', check: s => s.hydration >= 6 },
  { id: 'focus_2', title: 'Sprint Pair', desc: 'Log 2+ focus sessions', icon: 'timer', check: s => s.focusHistory.length >= 2 },
  { id: 'workout_1', title: 'Body First', desc: 'Finish a workout session', icon: 'dumbbell', check: s => s.workoutLogCount >= 1 },
  { id: 'reflect_1', title: 'Self-Kindness', desc: 'Save a reflection or RSD reset', icon: 'heart', check: s => s.reflections.length >= 1 },
  { id: 'school_prog', title: 'Ahead of the Cram', desc: 'Update assignment progress to 50%+', icon: 'graduation-cap', check: s => s.assignments.some(a => a.progress >= 50) }
];

const DEFAULT_STATE = {
  user: {
    name: 'Friend',
    brainType: 'time_management',
    coachingStyle: 'warm',
    theme: 'calm', // 'calm' | 'emerald' | 'amber'
    darkMode: false,
    autoTheme: false,
    reducedMotion: false,
    medCheck: 'Not logged today',
    sleepGoalHrs: 7.5,
    notificationsEnabled: false,
    fontSize: 'normal' // 'normal' | 'large'
  },
  demographics: {
    ageBracket: 'unspecified', // 'unspecified' | 'teen_13_17' | 'young_adult_18_25' | 'adult_26_39' | 'midlife_40_54' | 'older_55_plus'
    pronouns: '',
    lifeStage: [],             // ['student', 'working', 'shift_worker', 'caregiver', 'entrepreneur', 'retired']
    tracksCycle: 'ask',        // 'ask' | 'yes' | 'no'
    activityLevel: 'moderate', // 'sedentary' | 'light' | 'moderate' | 'active'
    sensoryPref: 'balanced'    // 'minimal' | 'balanced' | 'energizing'
  },
  energy: 3,
  supportMode: 'standard', // 'survival' | 'gentle' | 'standard' | 'hyperfocus'
  bodyCheck: { water: false, fed: false, meds: false, moved: false, rested: false },
  leavePlanner: { arriveAt: '14:00', commuteMins: 25, prepMins: 20, bufferMins: 15 },
  workSchedule: {
    site: '',
    shifts: []
  },
  dayBlocks: [
    { id: 'db-1', slot: 'Morning', startHour: 7, endHour: 11, focus: 'Water, gentle launch, 1 urgent task' },
    { id: 'db-2', slot: 'Midday', startHour: 11, endHour: 15, focus: 'Deep work sprint + protein lunch' },
    { id: 'db-3', slot: 'Afternoon', startHour: 15, endHour: 19, focus: 'Workout / walk + lighter errands' },
    { id: 'db-4', slot: 'Evening', startHour: 19, endHour: 23, focus: 'Brain dump, wind-down & rest' }
  ],
  sensoryChecks: { noise: false, light: false, temp: false, hunger: false, move: false },
  mood: 'calm', // 'calm' | 'scattered' | 'wired' | 'overloaded' | 'flat'
  hardStop: { title: 'Next commitment', time: '16:00', bufferMins: 15, note: '' },
  anchorHabit: { text: 'Eat a quick bite before caffeine', done: false, doneDate: '' },
  homeCustomizeOpen: false,
  homeCards: {
    timeAnchor: true,
    hardStop: true,
    mood: true,
    bodyBasics: true,
    launchers: true,
    anchor: true,
    wrap: true,
    hydration: true,
    glance: true
  },
  momentumXP: 120,
  activeDays: 3,
  hydration: 3,
  hydrationGoal: 9,
  nutritionAutoSync: true,
  calorieGoal: 2450,
  proteinGoal: 135,
  _savedAt: 0,
  dietaryNotes: '',
  fuelFilter: 'all',     // 'all' | 'safe'
  savedMeals: [],        // user-favorited meals for 1-tap logging
  customRecipes: [],     // user-created recipes
  yesterdayMeals: [      // sample starter for quick duplicate
    { name: 'Savory Breakfast Skillet', cal: 480, protein: 29, carbs: 32, fat: 26, fiber: 4, cat: 'Breakfast' },
    { name: 'Honey Pecan Yogurt Bowl', cal: 390, protein: 19, carbs: 42, fat: 16, fiber: 4, cat: 'Lunch' }
  ],
  mealConsistency: [     // 7-day consistency snapshot (true = >=80% goal)
    { day: 'Mon', hit: true, pct: 92 },
    { day: 'Tue', hit: true, pct: 86 },
    { day: 'Wed', hit: false, pct: 64 },
    { day: 'Thu', hit: true, pct: 88 },
    { day: 'Fri', hit: true, pct: 95 },
    { day: 'Sat', hit: false, pct: 70 },
    { day: 'Today', hit: false, pct: 0 }
  ],
  activeTab: 'home',
  homeSub: 'overview',   // 'overview' | 'tasks' | 'routines' | 'schedule' | 'dump'
  todaySub: 'tasks',     // legacy alias kept safe
  mealsSub: 'diary',     // 'diary' | 'recipes' | 'groceries' | 'prefs'
  workoutSub: 'session', // 'session' | '61225' | 'stretch' | 'rehab' | 'body' | 'prefs'
  focusSub: 'focus',     // 'focus' | 'reset' | 'workbook' | 'learn' | 'cycle'
  youSub: 'coach',       // 'coach' | 'calibration' | 'badges' | 'settings'
  filterByEnergy: false,
  fitnessPrefs: {
    gymKey: 'home_bodyweight',
    equipment: 'bodyweight',
    customEquipment: ['bodyweight'],
    goalKey: 'gain_weight',
    goal: 'Gain Weight & Build Mass',
    groups: ['Legs', 'Push', 'Pull', 'Core'],
    focusAreas: [], // up to 2 individual areas: Legs | Glutes | Chest | Shoulders | Back | Arms | Core
    exercisesPerDay: 'auto',
    currentWeightLb: '',
    targetWeightLb: ''
  },
  tasks: [
    { id: 't1', title: 'Draft outline for weekly project', energy: 2, minutes: 20, priority: 'urgent', done: false, steps: [{ id: 's1', text: 'Open doc & write title only', done: true }, { id: 's2', text: 'Jot 3 messy bullets', done: false }] },
    { id: 't2', title: 'Reply to one important message', energy: 1, minutes: 5, priority: 'urgent', done: false, steps: [] },
    { id: 't3', title: '20-min movement or walk', energy: 2, minutes: 20, priority: 'medium', done: false, steps: [] },
    { id: 't4', title: 'Clear 5 items off desk', energy: 1, minutes: 5, priority: 'low', done: false, steps: [] }
  ],
  routines: [
    { id: 'r-morning', name: 'Gentle Morning Launch', minutes: 15, steps: ['Drink one glass of water', 'Get 2 min daylight', 'Pick ONLY top 1–2 priorities', 'Quick shoulder rolls'] },
    { id: 'r-reset', name: '1-Hour Home Reset', minutes: 20, steps: ['Upbeat playlist + timer', 'Trash sweep', 'Dishes to sink', 'Stray clothes to hamper', 'Clear one flat surface'] },
    { id: 'r-evening', name: 'Evening Wind-Down', minutes: 15, steps: ['Brain dump tomorrow’s worries', 'Prep water & outfit', 'Plug phone away from bed', '3 slow breaths'] }
  ],
  activeRoutine: null,
  userGoals: [],
  customMenus: [],
  ffChain: 'all',
  ffFitOnly: false,
  ffQuery: '',
  safeFoods: [],
  ndEatBarrier: 'overwhelmed',
  countdowns: [
    { id: 'cd1', title: 'Next Assignment Due', daysLeft: 1 },
    { id: 'cd2', title: 'Weekly Reset Day', daysLeft: 4 }
  ],
  courses: [
    { id: 'c1', name: 'Research Methods', code: 'PSY-510', color: '#3b6e8c' },
    { id: 'c2', name: 'Organizational Behavior', code: 'PSY-540', color: '#4d8b7a' }
  ],
  assignments: [
    { id: 'a1', courseId: 'c1', title: 'Literature Review Summary', dueDays: 4, estHours: 4, progress: 25 },
    { id: 'a2', courseId: 'c2', title: 'Case Study Reflection', dueDays: 2, estHours: 2, progress: 40 },
    { id: 'a3', courseId: 'c1', title: 'Weekly Discussion Post', dueDays: 1, estHours: 1, progress: 0 }
  ],
  focusHistory: [
    { id: 'fh1', label: 'Morning planning sprint', minutes: 15, date: new Date().toISOString() }
  ],
  timer: { workMins: 25, breakMins: 5, mode: 'work', secondsLeft: 25 * 60, running: false, label: 'Focus Sprint', noise: 'off', volume: 0.16, autoBreak: false, boundTaskId: '', boundAssignId: '', intention: '' },
  parkingLot: '',
  zenMode: false,
  breathPattern: 'box', // 'box' | '478' | 'sigh'
  wbFilter: 'all', // 'all' | 'RSD Reset' | 'Workbook'
  wbPromptIdx: 0,
  cycleLog: [],
  currentWorkout: [],
  workoutCheckoffs: {},
  workoutLogCount: 0,
  workoutCheckinMood: 'Ready',
  workoutPreset: 'full_body', // 'full_body' | 'upper' | 'lower_core' | 'quick_10' | 'core_posture'
  workoutHistory: [],
  exerciseNotes: {},
  setLogs: {},
  exPerfHistory: {},   // exId -> [{ date, iso, topW, topR, sets, uni, asym, effort }]
  exSwaps: {},         // exId -> swap-away count (deprioritized over time)
  exCompletions: {},   // exId -> times completed
  recentWorkoutIds: [], // last ~18 exercise IDs used for anti-repeat rotation
  recentWarmupIds: [],  // last ~16 warm-up IDs used for fresh RAMP rotation
  workoutCoach: {
    autoProgress: true,
    autoDeload: true,
    smartSwaps: true,
    noveltyMode: 'balanced', // 'balanced' | 'high' | 'consistent'
    deloadActive: false,
    deloadStartedAt: '',
    lastEffort: '',
    lastSessionIso: '',
    sessionsSinceDeload: 0,
    lastPreset: ''
  },
  warmupLogs: {},
  wkWarmupActive: false,
  wkWarmupIdx: 0,
  schoolFilter: 'all',
  scOpenAssign: {},
  onboarded: false,
  ndProfiles: ['adhd'],
  quietHours: { enabled: true, start: '22:00', end: '08:00' },
  lastBackupDate: '',
  sleepHoursBand: '', // exerciseId -> '25lb x 10'
  warmupCheckoffs: {}, // warmupId -> boolean
  rehabExcludes: { achilles: false, knee: false, back: false, shoulder: false },
  restTimer: { secondsLeft: 0, running: false, total: 60 },
  stretchIdx: 0,
  stretchSecLeft: 0,
  stretchRunning: false,
  sixTwelveChecks: {}, // 'blockIdx-exIdx-round' -> boolean
  bodyMetric: 'weight', // 'weight' | 'waist'
  showMvmModal: false,
  bodyProgress: [
    { date: 'Wk 1', weight: 162, waist: 31.5 },
    { date: 'Wk 2', weight: 161.2, waist: 31.2 },
    { date: 'Wk 3', weight: 160.8, waist: 31.0 }
  ],
  meals: [
    { id: 'm1', name: '2 scrambled eggs on toast', cal: 290, protein: 16, cat: 'Breakfast', time: '08:30' },
    { id: 'm2', name: 'Almonds (1 oz / 23 nuts)', cal: 165, protein: 6, cat: 'Snack', time: '11:15' }
  ],
  groceries: [
    { id: 'g1', name: 'Greek yogurt', aisle: 'Dairy', done: false },
    { id: 'g2', name: 'Breakfast sausage links', aisle: 'Protein', done: false },
    { id: 'g3', name: 'Almonds & pecans', aisle: 'Pantry', done: false },
    { id: 'g4', name: 'Frozen broccoli', aisle: 'Frozen', done: true }
  ],
  rsdState: { feeling: '', thought: '', reframe: '' },
  cyclePhase: 'follicular',
  cycleNotes: '',
  cycleProfile: { lastPeriodStart: '', cycleLength: 28, periodLength: 5, periodStarts: [], todaySymptoms: [] },
  appleHealthSync: { lastBody: '', lastCycle: '', lastFood: '', source: '', foodSummary: null },
  reflections: [
    { id: 'ref1', date: new Date().toLocaleDateString(), type: 'Check-In', text: 'Starting with one tiny win lowers overwhelm way faster than forcing a huge plan.' }
  ],
  coachMessages: [
    { role: 'assistant', text: "Hey! I'm Aviva. Zero guilt, zero clutter — we work with how your brain actually ticks today. Check your energy level or tap a prompt below and I'll help you pick the smallest doable win." }
  ]
};

const LEGACY_STORAGE_KEYS = ['aviva_adhd_coach_full_v2', 'aviva_adhd_coach_full_v1', 'aviva_state'];

function isPlainObj(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function mergePlainObj(base, patch) {
  const out = { ...(isPlainObj(base) ? base : {}) };
  if (!isPlainObj(patch)) return out;
  Object.keys(patch).forEach(k => {
    if (patch[k] !== undefined && patch[k] !== null) out[k] = patch[k];
  });
  return out;
}

const KNOWN_STATE_KEYS = new Set([
  ...Object.keys(DEFAULT_STATE),
  'avivaBackupVersion', 'exportedAt', 'profile', 'mode', 'energyLevel', 'ndProfile',
  'shifts', 'schedule', 'workouts', 'name', 'pronouns', 'ageBracket', 'lifeStage',
  'tracksCycle', 'activityLevel', 'sensoryPref', 'brainType', 'coachingStyle',
  'theme', 'darkMode', 'autoTheme', 'reducedMotion', 'fontSize', 'goalKey', 'equipment'
]);

function unwrapStatePayload(raw) {
  if (!isPlainObj(raw)) return null;
  const wrapperKeys = ['state', 'data', 'backup', 'aviva', 'appState', 'payload'];
  for (const wk of wrapperKeys) {
    if (isPlainObj(raw[wk])) {
      const innerKeys = Object.keys(raw[wk]).filter(k => KNOWN_STATE_KEYS.has(k));
      if (innerKeys.length > 0) return raw[wk];
    }
  }
  return raw;
}

function normalizeAndMergeState(rawInput, baseState, opts = {}) {
  const isImport = !!opts.isImport;
  const unwrapped = unwrapStatePayload(rawInput);
  if (!isPlainObj(unwrapped)) return { ok: false, reason: 'not_object' };

  const recognizedKeys = Object.keys(unwrapped).filter(k => KNOWN_STATE_KEYS.has(k));
  if (isImport && recognizedKeys.length === 0) {
    return { ok: false, reason: 'unrecognized' };
  }

  const p = { ...unwrapped };

  // Migrate legacy / flat profile shapes without losing data
  const profileObj = isPlainObj(p.profile) ? p.profile : null;
  if (profileObj && !isPlainObj(p.user)) {
    const userFromProfile = {};
    ['name', 'brainType', 'coachingStyle', 'theme', 'darkMode', 'autoTheme', 'reducedMotion', 'medCheck', 'sleepGoalHrs', 'notificationsEnabled', 'fontSize'].forEach(k => {
      if (profileObj[k] !== undefined && profileObj[k] !== null) userFromProfile[k] = profileObj[k];
    });
    if (Object.keys(userFromProfile).length) p.user = userFromProfile;
    const demoFromProfile = {};
    ['ageBracket', 'pronouns', 'lifeStage', 'tracksCycle', 'activityLevel', 'sensoryPref'].forEach(k => {
      if (profileObj[k] !== undefined && profileObj[k] !== null) demoFromProfile[k] = profileObj[k];
    });
    if (Object.keys(demoFromProfile).length && !isPlainObj(p.demographics)) p.demographics = demoFromProfile;
    if (isPlainObj(profileObj.fitnessPrefs) && !isPlainObj(p.fitnessPrefs)) p.fitnessPrefs = profileObj.fitnessPrefs;
    if (Array.isArray(profileObj.ndProfiles) && !Array.isArray(p.ndProfiles)) p.ndProfiles = profileObj.ndProfiles;
  }

  // Lift flat top-level profile keys if user/demographics/fitnessPrefs weren't nested
  const flatUser = {};
  ['name', 'brainType', 'coachingStyle', 'theme', 'darkMode', 'autoTheme', 'reducedMotion', 'medCheck', 'sleepGoalHrs', 'notificationsEnabled', 'fontSize'].forEach(k => {
    if (p[k] !== undefined && p[k] !== null) flatUser[k] = p[k];
  });
  if (Object.keys(flatUser).length) p.user = mergePlainObj(flatUser, p.user);

  const flatDemo = {};
  ['ageBracket', 'pronouns', 'lifeStage', 'tracksCycle', 'activityLevel', 'sensoryPref'].forEach(k => {
    if (p[k] !== undefined && p[k] !== null) flatDemo[k] = p[k];
  });
  if (Object.keys(flatDemo).length) p.demographics = mergePlainObj(flatDemo, p.demographics);

  const flatFit = {};
  ['gymKey', 'equipment', 'customEquipment', 'goalKey', 'goal', 'groups', 'focusAreas', 'exercisesPerDay'].forEach(k => {
    if (p[k] !== undefined && p[k] !== null) flatFit[k] = p[k];
  });
  if (Object.keys(flatFit).length) p.fitnessPrefs = mergePlainObj(flatFit, p.fitnessPrefs);

  if (p.supportMode === undefined && typeof p.mode === 'string') p.supportMode = p.mode;
  if (p.energy === undefined && typeof p.energyLevel === 'number') p.energy = p.energyLevel;
  if (!Array.isArray(p.ndProfiles) && p.ndProfile) {
    p.ndProfiles = Array.isArray(p.ndProfile) ? p.ndProfile : [String(p.ndProfile)];
  }
  if (!Array.isArray(p.workoutHistory) && Array.isArray(p.workouts)) p.workoutHistory = p.workouts;
  if (!isPlainObj(p.workSchedule) && Array.isArray(p.shifts)) {
    p.workSchedule = { site: typeof p.site === 'string' ? p.site : '', shifts: p.shifts };
  }

  const base = structuredClone(isPlainObj(baseState) ? baseState : DEFAULT_STATE);
  const def = structuredClone(DEFAULT_STATE);

  // Copy safe primitive top-level fields from p over base
  const scalarKeys = [
    'energy', 'supportMode', 'mood', 'homeCustomizeOpen', 'momentumXP', 'activeDays',
    'hydration', 'hydrationGoal', 'nutritionAutoSync', 'showAllMacros', 'calorieGoal', 'proteinGoal', 'dietaryNotes', 'fuelFilter', '_savedAt',
    'activeTab', 'homeSub', 'todaySub', 'mealsSub', 'workoutSub', 'focusSub', 'youSub',
    'filterByEnergy', 'activeRoutine', 'parkingLot', 'breathPattern', 'wbFilter', 'wbPromptIdx',
    'workoutLogCount', 'workoutCheckinMood', 'workoutPreset', 'wkWarmupActive', 'wkWarmupIdx',
    'schoolFilter', 'onboarded', 'lastBackupDate', 'sleepHoursBand', 'stretchIdx',
    'stretchSecLeft', 'bodyMetric', 'showMvmModal', 'cyclePhase', 'cycleNotes'
  ];
  scalarKeys.forEach(k => {
    if (p[k] !== undefined && p[k] !== null) base[k] = p[k];
  });

  // Safe array replacement (only overwrite base when p explicitly supplies an Array)
  const arrayKeys = [
    'tasks', 'routines', 'countdowns', 'courses', 'assignments', 'focusHistory',
    'cycleLog', 'currentWorkout', 'workoutHistory', 'recentWorkoutIds', 'recentWarmupIds',
    'bodyProgress', 'meals', 'groceries', 'savedMeals', 'customRecipes',
    'yesterdayMeals', 'mealConsistency', 'reflections', 'coachMessages'
  ];
  arrayKeys.forEach(k => {
    if (Array.isArray(p[k])) base[k] = p[k];
    else if (!Array.isArray(base[k])) base[k] = def[k];
  });
  if (Array.isArray(p.dayBlocks)) base.dayBlocks = p.dayBlocks;
  if (p.cycleProfile && typeof p.cycleProfile === 'object') base.cycleProfile = { ...(def.cycleProfile || {}), ...(base.cycleProfile || {}), ...p.cycleProfile, periodStarts: Array.isArray(p.cycleProfile.periodStarts) ? p.cycleProfile.periodStarts : (base.cycleProfile?.periodStarts || []), todaySymptoms: Array.isArray(p.cycleProfile.todaySymptoms) ? p.cycleProfile.todaySymptoms : [] };
  else if (!base.cycleProfile) base.cycleProfile = structuredClone(def.cycleProfile);
  else if (!Array.isArray(base.dayBlocks)) base.dayBlocks = def.dayBlocks;

  if (Array.isArray(p.ndProfiles) && p.ndProfiles.length) base.ndProfiles = p.ndProfiles;
  else if (!Array.isArray(base.ndProfiles) || !base.ndProfiles.length) base.ndProfiles = def.ndProfiles;

  // Deep-merge structured nested objects safely
  base.user = mergePlainObj(mergePlainObj(def.user, base.user), p.user);
  base.demographics = mergePlainObj(mergePlainObj(def.demographics, base.demographics), p.demographics);
  base.demographics.lifeStage = Array.isArray(p.demographics?.lifeStage)
    ? p.demographics.lifeStage
    : (Array.isArray(base.demographics.lifeStage) ? base.demographics.lifeStage : []);

  base.fitnessPrefs = mergePlainObj(mergePlainObj(def.fitnessPrefs, base.fitnessPrefs), p.fitnessPrefs);
  if (!Array.isArray(base.fitnessPrefs.groups) || !base.fitnessPrefs.groups.length) base.fitnessPrefs.groups = [...def.fitnessPrefs.groups];
  if (!Array.isArray(base.fitnessPrefs.customEquipment) || !base.fitnessPrefs.customEquipment.length) base.fitnessPrefs.customEquipment = [...def.fitnessPrefs.customEquipment];
  if (!Array.isArray(base.fitnessPrefs.focusAreas)) base.fitnessPrefs.focusAreas = [];

  base.timer = { ...mergePlainObj(mergePlainObj(def.timer, base.timer), p.timer), running: false };
  base.bodyCheck = mergePlainObj(mergePlainObj(def.bodyCheck, base.bodyCheck), p.bodyCheck);
  base.leavePlanner = mergePlainObj(mergePlainObj(def.leavePlanner, base.leavePlanner), p.leavePlanner);
  base.workSchedule = mergePlainObj(mergePlainObj(def.workSchedule, base.workSchedule), p.workSchedule);
  base.workSchedule.shifts = Array.isArray(p.workSchedule?.shifts)
    ? p.workSchedule.shifts
    : (Array.isArray(base.workSchedule.shifts) ? base.workSchedule.shifts : []);
  base.sensoryChecks = mergePlainObj(mergePlainObj(def.sensoryChecks, base.sensoryChecks), p.sensoryChecks);
  base.hardStop = mergePlainObj(mergePlainObj(def.hardStop, base.hardStop), p.hardStop);
  base.anchorHabit = mergePlainObj(mergePlainObj(def.anchorHabit, base.anchorHabit), p.anchorHabit);
  base.homeCards = mergePlainObj(mergePlainObj(def.homeCards, base.homeCards), p.homeCards);
  base.rehabExcludes = mergePlainObj(mergePlainObj(def.rehabExcludes, base.rehabExcludes), p.rehabExcludes);
  base.workoutCoach = mergePlainObj(mergePlainObj(def.workoutCoach, base.workoutCoach), p.workoutCoach);
  base.appleHealthSync = mergePlainObj(mergePlainObj(def.appleHealthSync, base.appleHealthSync), p.appleHealthSync);
  base.quietHours = mergePlainObj(mergePlainObj(def.quietHours, base.quietHours), p.quietHours);
  base.rsdState = mergePlainObj(mergePlainObj(def.rsdState, base.rsdState), p.rsdState);

  // Dictionary maps: merge when importing so existing history isn't wiped unless replaced
  const mapKeys = ['exerciseNotes', 'setLogs', 'exPerfHistory', 'exSwaps', 'exCompletions', 'warmupCheckoffs', 'sixTwelveChecks', 'workoutCheckoffs', 'warmupLogs', 'scOpenAssign'];
  mapKeys.forEach(k => {
    if (isPlainObj(p[k])) base[k] = isImport ? mergePlainObj(base[k], p[k]) : { ...p[k] };
    else if (!isPlainObj(base[k])) base[k] = {};
  });

  // Always reset transient runtime states
  base.zenMode = false;
  base.restTimer = { secondsLeft: 0, running: false, total: 60 };
  base.stretchRunning = false;

  // On import, keep user onboarded so older backups / partial profiles don't re-trigger the setup wizard
  if (isImport && p.onboarded !== false) {
    base.onboarded = true;
  }

  // Migrate legacy coaching archetypes to clinical Executive Function Support Domains
  if (base.user?.brainType && LEGACY_BRAIN_TYPE_MAP[base.user.brainType]) {
    base.user.brainType = LEGACY_BRAIN_TYPE_MAP[base.user.brainType];
  }
  if (!BRAIN_TYPES[base.user?.brainType]) base.user.brainType = 'time_management';

  // Normalize legacy tab & sub-tab names
  if (base.activeTab === 'today') { base.activeTab = 'home'; if (!base.homeSub) base.homeSub = base.todaySub || 'tasks'; }
  if (base.activeTab === 'wellness') base.activeTab = 'focus';
  if (base.activeTab === 'progress') base.activeTab = 'you';
  if (base.activeTab === 'workouts') base.activeTab = 'workout';
  if (base.todaySub === 'school') base.todaySub = 'tasks';
  if (base.workoutSub === 'library') base.workoutSub = 'session';
  if (base.focusSub === 'strains') base.focusSub = 'focus';

  return { ok: true, state: base, recognizedKeys };
}

const AvivaDB = (() => {
  const DB_NAME = 'aviva_durable_db';
  const STORE = 'snapshots';
  let dbPromise = null;
  const open = () => {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  };
  return {
    async put(key, val) {
      const db = await open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).put(val, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    },
    async get(key) {
      const db = await open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readonly');
          const req = tx.objectStore(STORE).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    },
    async clear() {
      const db = await open();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    }
  };
})();

let loadedFromLocalStorage = false;
function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const k of LEGACY_STORAGE_KEYS) {
        const legacy = localStorage.getItem(k);
        if (legacy) { raw = legacy; break; }
      }
    }
    if (!raw && typeof localStorage.length === 'number') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^aviva/i.test(k)) {
          const cand = localStorage.getItem(k);
          if (cand && cand.startsWith('{')) { raw = cand; break; }
        }
      }
    }
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const res = normalizeAndMergeState(parsed, DEFAULT_STATE, { isImport: false });
    if (res.ok) {
      loadedFromLocalStorage = true;
      return res.state;
    }
    return structuredClone(DEFAULT_STATE);
  } catch (e) {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();
let timerInterval = null;
let charts = {};
let audioCtx = null, noiseNode = null, noiseGain = null;
let confirmCallback = null;

function serializeStateSnapshot() {
  return JSON.stringify({ ...state, timer: { ...state.timer, running: false } });
}

function saveState() {
  state._savedAt = Date.now();
  const snap = serializeStateSnapshot();
  try { localStorage.setItem(STORAGE_KEY, snap); } catch (e) {}
  try { AvivaDB.put('current', snap); } catch (e) {}
  updateGlobalCounters();
}

async function hydrateFromDurableStore() {
  try {
    if (navigator?.storage?.persist) navigator.storage.persist().catch(() => {});
  } catch (e) {}
  try {
    const idbRaw = await AvivaDB.get('current');
    if (idbRaw) {
      const parsed = typeof idbRaw === 'string' ? JSON.parse(idbRaw) : idbRaw;
      const idbTs = Number(parsed?._savedAt) || 0;
      const localTs = Number(state?._savedAt) || 0;
      const shouldRestore = !loadedFromLocalStorage || (idbTs > localTs);
      if (shouldRestore) {
        const res = normalizeAndMergeState(parsed, DEFAULT_STATE, { isImport: false });
        if (res.ok) {
          state = res.state;
          if (!state.currentWorkout || !state.currentWorkout.length) {
            state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset);
          }
          try { localStorage.setItem(STORAGE_KEY, serializeStateSnapshot()); } catch (e) {}
          loadedFromLocalStorage = true;
          applyThemeAndMotion();
          render();
          return true;
        }
      }
    }
    if (loadedFromLocalStorage) {
      AvivaDB.put('current', serializeStateSnapshot());
    }
  } catch (e) {}
  return false;
}

function addXP(amount, reason) {
  state.momentumXP += amount;
  saveState();
  if (reason) showToast(`+${amount} XP — ${reason}`);
}

function resolveAutoTheme() {
  const now = new Date();
  const h = now.getHours();
  const qh = state.quietHours || { enabled: true, start: '22:00', end: '08:00' };
  const sH = Number(String(qh.start || '22:00').split(':')[0]);
  const eH = Number(String(qh.end || '08:00').split(':')[0]);
  const inQuiet = qh.enabled && (sH > eH ? (h >= sH || h < eH) : (h >= sH && h < eH));
  const nd = Array.isArray(state.ndProfiles) ? state.ndProfiles : [];

  if (inQuiet || h >= 22 || h < 6) {
    return { theme: 'plum', darkMode: true, reason: 'Quiet hours / late night' };
  }
  if (state.energy <= 1) {
    return { theme: 'mono', darkMode: !!state.user.darkMode, reason: 'Very low energy — low-stim mode' };
  }
  if (state.supportMode === 'survival' || state.mood === 'overloaded' || nd.includes('burnout')) {
    return { theme: 'forest', darkMode: !!state.user.darkMode, reason: 'Recovery / overload calm' };
  }
  if (state.activeTab === 'school' || (state.activeTab === 'focus' && state.focusSub === 'workbook')) {
    return { theme: 'sepia', darkMode: !!state.user.darkMode, reason: 'Reading & writing eye comfort' };
  }
  if (nd.includes('dyslexia')) {
    return { theme: 'cream', darkMode: !!state.user.darkMode, reason: 'Dyslexia warm paper tint' };
  }
  if (h >= 18 && h < 22) {
    return { theme: 'lavender', darkMode: !!state.user.darkMode, reason: 'Evening wind-down' };
  }
  if (state.activeTab === 'workout' || state.energy >= 4) {
    return { theme: 'amber', darkMode: !!state.user.darkMode, reason: 'Active energy focus' };
  }
  if (h >= 6 && h < 11) {
    return { theme: 'mint', darkMode: !!state.user.darkMode, reason: 'Gentle morning lift' };
  }
  return { theme: state.user.theme || 'calm', darkMode: !!state.user.darkMode, reason: 'Balanced default' };
}

function getEffectiveThemeInfo() {
  if (state.user.autoTheme) return { ...resolveAutoTheme(), isAuto: true };
  return { theme: state.user.theme || 'calm', darkMode: !!state.user.darkMode, reason: 'Manual selection', isAuto: false };
}

function applyThemeAndMotion() {
  const html = document.documentElement;
  const eff = getEffectiveThemeInfo();
  html.setAttribute('data-theme', eff.theme);
  html.classList.toggle('dark', !!eff.darkMode);
  html.classList.toggle('reduced-motion', !!state.user.reducedMotion);
  html.style.fontSize = state.user.fontSize === 'large' ? '17px' : '16px';
  const mh = document.getElementById('mobile-header');
  if (mh) mh.style.background = eff.darkMode ? 'rgba(20,24,32,0.92)' : 'rgba(255,255,255,0.88)';
}

// Evidence-based parameters aligned with ACSM (2026), NSCA & ISSN guidelines
const BODY_GOALS = {
  gain_weight: {
    label: 'Gain Weight & Build Mass', sets: 4, reps: '8–10', restSecs: 120,
    recommendedCount: 5, sessionVolNote: '5 exercises × 4 sets = 20 hard sets (~45–55 min; avoids junk volume)',
    rir: '1–3 RIR', load: '67–80% 1RM', weeklySets: '10+ sets/muscle/wk',
    progression: 'Double progression: once you hit 10 clean reps across all sets, add 2.5–5 lb next session.',
    calTarget: 2450, proTarget: 135,
    tip: 'Target a modest +300–500 kcal surplus (~0.5–1 lb/wk) with 1.6–2.0 g/kg protein and compound lifts first.'
  },
  build_muscle: {
    label: 'Build Muscle / Hypertrophy', sets: 3, reps: '8–12', restSecs: 120,
    recommendedCount: 6, sessionVolNote: '6 exercises × 3 sets = 18 hard sets (~45–55 min; balanced angles)',
    rir: '1–3 RIR', load: '67–85% 1RM', weeklySets: '10–16 sets/muscle/wk',
    progression: 'Add 1–2 reps per set over time; increase load slightly when hitting 12 clean reps.',
    calTarget: 2150, proTarget: 125,
    tip: 'Hit major muscle groups ≥2×/wk with controlled lowering (eccentric) and 1–3 reps left in the tank.'
  },
  strength: {
    label: 'Get Stronger', sets: 4, reps: '4–6', restSecs: 180,
    recommendedCount: 4, sessionVolNote: '4 compound-first lifts × 4 sets = 16 hard sets (protects CNS quality)',
    rir: '1–2 RIR', load: '80–90% 1RM', weeklySets: '6–12 heavy sets/lift/wk',
    progression: 'Keep form crisp with full rest (2–5 min on big lifts). Add 5 lb when all sets hit 6 clean reps.',
    calTarget: 2200, proTarget: 125,
    tip: 'Prioritize multi-joint compounds early while your nervous system is fresh; full recovery between sets.'
  },
  lose_fat: {
    label: 'Lean Out & Preserve Muscle', sets: 3, reps: '8–12', restSecs: 90,
    recommendedCount: 5, sessionVolNote: '5 exercises × 3 sets = 15 hard sets (preserves lean mass in a deficit)',
    rir: '2–3 RIR', load: '65–80% 1RM', weeklySets: '8–12 sets/muscle/wk',
    progression: 'Maintain strength and reps during a modest calorie deficit so weight lost comes from fat, not muscle.',
    calTarget: 1750, proTarget: 120,
    tip: 'Keep moderate-to-heavy lifting to protect lean mass; pair with daily walking and steady protein.'
  },
  endurance: {
    label: 'Energy & Muscular Endurance', sets: 3, reps: '15–20', restSecs: 45,
    recommendedCount: 7, sessionVolNote: '7 lighter exercises × 3 sets (broader conditioning with short rests)',
    rir: '2–4 RIR', load: '<67% 1RM', weeklySets: '6–10 sets/muscle/wk',
    progression: 'Reduce rest slightly or add 2–3 reps per set before raising resistance.',
    calTarget: 2050, proTarget: 110,
    tip: 'Light-to-moderate loads with short rests build fatigue resistance and aerobic stamina.'
  },
  mobility: {
    label: 'Mobility & Joint Health', sets: 2, reps: '8–10 slow', restSecs: 45,
    recommendedCount: 5, sessionVolNote: '5 controlled drills × 2 sets (quality ROM without fatigue)',
    rir: '3–4 RIR', load: 'Light / BW', weeklySets: '2–4×/wk gentle',
    progression: 'Expand pain-free range of motion and slow end-range control before adding load.',
    calTarget: 2000, proTarget: 100,
    tip: 'Focus on posture, joint control, and pain-free range of motion—never force through sharp pain.'
  }
};

const FOCUS_AREAS = ['Legs', 'Glutes', 'Chest', 'Shoulders', 'Back', 'Arms', 'Core'];

function matchesFocusArea(ex, area) {
  const n = (ex?.name || '').toLowerCase();
  const g = ex?.group || '';
  if (area === 'Legs') return g === 'Legs' && !/glute bridge/.test(n);
  if (area === 'Glutes') return /glute|rdl|deadlift|lunge|split squat|squat/.test(n);
  if (area === 'Chest') return /chest|bench|push-up|pushup|fly|incline/.test(n);
  if (area === 'Shoulders') return /shoulder|overhead|pike|ohp/.test(n);
  if (area === 'Back') return /row|lat pull|pulldown|superman|y-t-w/.test(n);
  if (area === 'Arms') return /curl|dip|tricep|push-up|row/.test(n);
  if (area === 'Core') return g === 'Core';
  return false;
}

function getExerciseAreas(ex) {
  return FOCUS_AREAS.filter(a => matchesFocusArea(ex, a));
}

// Separate, singular warm-up exercises (one movement per card, never combined)
const WARMUP_BY_AREA = {
  General: [
    { id: 'wu-march', phase: 'Raise', name: 'Light March in Place', time: '2 min', fig: 'lunge', group: 'All', desc: 'Lift knees gently at an easy pace to raise heart rate and warm joints.' },
    { id: 'wu-stepjack', phase: 'Raise', name: 'Low-Impact Step Jacks', time: '90 sec', fig: 'carry', group: 'All', desc: 'Step one foot out at a time while lifting arms gently overhead.' },
    { id: 'wu-toetouch', phase: 'Raise', name: 'Alternating Cross-Body Reaches', time: '60 sec', fig: 'lunge', group: 'All', desc: 'Easy torso twist reaching toward opposite knee to wake up circulation.' },
    { id: 'wu-sidewalk', phase: 'Raise', name: 'Lateral Side Steps', time: '60 sec', fig: 'squat', group: 'All', desc: 'Step gently side to side in a soft athletic stance.' }
  ],
  Legs: [
    { id: 'wu-hinge', phase: 'Mobilize', name: 'Bodyweight Hip Hinges', time: '10 reps', fig: 'squat', group: 'Legs', desc: 'Soft knees, push hips back with a flat spine to warm hamstrings.' },
    { id: 'wu-swings', phase: 'Mobilize', name: 'Leg Swings', time: '8 / side', fig: 'lunge', group: 'Legs', desc: 'Hold a wall and swing each leg gently forward and back.' },
    { id: 'wu-latlunge', phase: 'Mobilize', name: 'Side-to-Side Hip Shifts', time: '8 / side', fig: 'squat', group: 'Legs', desc: 'Wide stance, gently shift weight into one hip then the other.' },
    { id: 'wu-anklerock', phase: 'Mobilize', name: 'Wall Ankle Rocks', time: '10 / side', fig: 'lunge', group: 'Legs', desc: 'Drive knee gently toward the wall keeping heel flat to prep squat depth.' }
  ],
  Glutes: [
    { id: 'wu-gbridge', phase: 'Activate', name: 'Glute Bridge Hold', time: '10 slow reps', fig: 'bridge', group: 'Glutes', desc: 'Squeeze glutes at the top for 1 second before lowering slowly.' },
    { id: 'wu-clamshell', phase: 'Activate', name: 'Side-Lying Clamshells', time: '10 / side', fig: 'bridge', group: 'Glutes', desc: 'Keep feet together and lift top knee cleanly without rolling hips.' },
    { id: 'wu-donkey', phase: 'Activate', name: 'Quadruped Hip Extensions', time: '8 / side', fig: 'bridge', group: 'Glutes', desc: 'On all fours, press heel gently upward keeping ribs braced.' },
    { id: 'wu-monster', phase: 'Activate', name: 'Quarter-Squat Lateral Steps', time: '10 / side', fig: 'squat', group: 'Glutes', desc: 'Stay slightly low and step out sideways to wake up outer hips.' }
  ],
  Chest: [
    { id: 'wu-wallpu', phase: 'Activate', name: 'Wall Push-Ups', time: '10 slow reps', fig: 'pushup', group: 'Chest', desc: 'Easy chest and front-shoulder prep before pressing.' },
    { id: 'wu-chestopen', phase: 'Mobilize', name: 'Dynamic Chest Openers', time: '12 reps', fig: 'pull', group: 'Chest', desc: 'Open arms wide with palms up, gently hug across chest between reps.' },
    { id: 'wu-incpu', phase: 'Activate', name: 'High-Incline Push-Ups', time: '8 slow reps', fig: 'pushup', group: 'Chest', desc: 'Hands on a bench or sturdy counter, steady shoulder blades.' },
    { id: 'wu-flooropen', phase: 'Mobilize', name: 'Open-Book Thoracic Twists', time: '6 / side', fig: 'bridge', group: 'Chest', desc: 'Side-lying, sweep top arm smoothly open across your chest.' }
  ],
  Shoulders: [
    { id: 'wu-armcirc', phase: 'Mobilize', name: 'Arm Circles', time: '30 sec', fig: 'pull', group: 'Shoulders', desc: 'Slow backward circles to lubricate shoulder joints without shrugging.' },
    { id: 'wu-wallslide', phase: 'Mobilize', name: 'Wall Angels', time: '8 slow reps', fig: 'pull', group: 'Shoulders', desc: 'Back against wall, glide forearms up slowly without arching ribs.' },
    { id: 'wu-yraise', phase: 'Activate', name: 'Standing Y-Raises', time: '10 reps', fig: 'carry', group: 'Shoulders', desc: 'Lift thumbs diagonally upward in a gentle Y shape.' },
    { id: 'wu-halo', phase: 'Mobilize', name: 'Unweighted Shoulder Halos', time: '6 / direction', fig: 'pull', group: 'Shoulders', desc: 'Circle hands slowly around your head keeping ribs stacked.' }
  ],
  Back: [
    { id: 'wu-pullapart', phase: 'Activate', name: 'Air Pull-Aparts', time: '12 reps', fig: 'pull', group: 'Back', desc: 'Draw shoulder blades back and down to wake up your upper back.' },
    { id: 'wu-wpress', phase: 'Activate', name: 'Standing W-Retractions', time: '10 reps', fig: 'pull', group: 'Back', desc: 'Tuck elbows toward ribs in a W shape and squeeze shoulder blades.' },
    { id: 'wu-thread', phase: 'Mobilize', name: 'Thread the Needle', time: '6 / side', fig: 'bridge', group: 'Back', desc: 'On all fours, gently glide one arm under chest to open mid-back.' },
    { id: 'wu-scappull', phase: 'Activate', name: 'Bent-Over Scapular Squeezes', time: '12 reps', fig: 'pull', group: 'Back', desc: 'Slight hip hinge, pinch shoulder blades gently without shrugging.' }
  ],
  Arms: [
    { id: 'wu-wrist', phase: 'Mobilize', name: 'Shoulder Rolls', time: '10 reps', fig: 'pull', group: 'Arms', desc: 'Slow backward rolls to loosen upper arms and traps.' },
    { id: 'wu-elbowcirc', phase: 'Mobilize', name: 'Elbow Circles', time: '8 / direction', fig: 'pull', group: 'Arms', desc: 'Keep upper arms level and draw gentle circles with forearms.' },
    { id: 'wu-wristroll', phase: 'Mobilize', name: 'Wrist Circles', time: '10 / direction', fig: 'carry', group: 'Arms', desc: 'Loosen forearms and wrists before gripping dumbbells or bars.' },
    { id: 'wu-aircurl', phase: 'Activate', name: 'Slow Air Curls', time: '12 reps', fig: 'pull', group: 'Arms', desc: 'Flex elbows slowly with light muscular tension to warm biceps.' }
  ],
  Core: [
    { id: 'wu-catcow', phase: 'Stabilize', name: 'Cat-Cow', time: '45 sec', fig: 'bridge', group: 'Core', desc: 'Move smoothly through spine flexion and extension with steady breaths.' },
    { id: 'wu-deadbug-wu', phase: 'Stabilize', name: 'Heel-Tap Dead Bugs', time: '6 / side', fig: 'bridge', group: 'Core', desc: 'Slow alternating heel taps keeping lower back resting gently down.' },
    { id: 'wu-birddog-wu', phase: 'Stabilize', name: 'Easy Bird-Dog Holds', time: '5 / side', fig: 'bridge', group: 'Core', desc: 'Pause 2 seconds reaching long with opposite arm and leg.' },
    { id: 'wu-brace', phase: 'Stabilize', name: 'Standing Exhale Bracing', time: '6 breaths', fig: 'carry', group: 'Core', desc: 'Exhale through pursed lips to feel your core tighten around your ribs.' }
  ]
};

function getGoalSpec() {
  return getPersonalizedTargets(state.fitnessPrefs);
}

// Computes weight-, experience-, and frequency-adjusted targets (ACSM / ISSN evidence-based)
// Intentionally omits somatotypes ("body type"), which lack evidence for altering set/rep prescriptions.
function getPersonalizedTargets(prefs) {
  const p = prefs || state.fitnessPrefs || {};
  const k = p.goalKey || 'gain_weight';
  const base = BODY_GOALS[k] || BODY_GOALS.gain_weight;
  let wt = Number(p.currentWeightLb) > 60 && Number(p.currentWeightLb) < 500 ? Number(p.currentWeightLb) : null;
  if (!wt && typeof state !== 'undefined' && Array.isArray(state.bodyProgress)) {
    const bpEntries = state.bodyProgress.filter(x => Number(x.weight) > 60 && Number(x.weight) < 500);
    if (bpEntries.length) wt = Number(bpEntries[bpEntries.length - 1].weight);
  }
  const exp = p.experience || 'beginner';
  const days = Math.max(2, Math.min(6, Number(p.daysPerWeek) || 3));

  const demo = (typeof state !== 'undefined' && state.demographics) ? state.demographics : {};
  const ageB = demo.ageBracket || 'unspecified';
  const actLvl = demo.activityLevel || 'moderate';

  let adjSets = base.sets;
  if (exp === 'beginner') adjSets = Math.max(2, base.sets - 1);
  else if (exp === 'advanced' && (k === 'gain_weight' || k === 'build_muscle')) adjSets = Math.min(5, base.sets + 1);
  if (ageB === 'older_55_plus') adjSets = Math.max(2, adjSets - 1); // joint-friendly volume recovery

  let calTarget = base.calTarget;
  let proTarget = base.proTarget;
  if (wt) {
    const actAdj = actLvl === 'sedentary' ? -1.0 : actLvl === 'light' ? -0.5 : actLvl === 'active' ? 1.0 : 0;
    const baseMult = days <= 2 ? 13.5 : days === 3 ? 14.5 : days === 4 ? 15.5 : 16.5;
    const maint = wt * Math.max(12, baseMult + actAdj);
    // Avoid aggressive deficits for teens (13-17)
    let delta = k === 'gain_weight' ? 350 : k === 'lose_fat' ? -350 : k === 'build_muscle' ? 150 : 0;
    if (ageB === 'teen_13_17' && delta < 0) delta = 0;
    const calFloor = ageB === 'teen_13_17' ? 1600 : 1200;
    calTarget = Math.max(calFloor, Math.round((maint + delta) / 50) * 50);
    let proPerLb = (k === 'gain_weight' || k === 'build_muscle' || k === 'lose_fat') ? 0.8 : (k === 'mobility' ? 0.65 : 0.73);
    if (ageB === 'midlife_40_54') proPerLb += 0.05;
    else if (ageB === 'older_55_plus') proPerLb += 0.1;
    proTarget = Math.max(60, Math.round((wt * Math.min(1.0, proPerLb)) / 5) * 5);
  } else if (ageB === 'midlife_40_54' || ageB === 'older_55_plus') {
    proTarget = proTarget + 10;
  }

  // Science-based exercise count per session (ACSM, NSCA, ISSN & kinesiology volume thresholds)
  let recCount = base.recommendedCount || 5;
  const countFactors = [base.label];
  if (exp === 'beginner') { recCount = Math.max(4, recCount - 1); countFactors.push('Beginner recovery'); }
  else if (exp === 'advanced' && (k === 'gain_weight' || k === 'build_muscle')) { recCount = Math.min(7, recCount + 1); countFactors.push('Advanced capacity'); }
  if (days <= 2) { recCount = Math.min(7, recCount + 1); countFactors.push('2×/wk full-body coverage'); }
  else if (days >= 5) { recCount = Math.max(4, recCount - 1); countFactors.push(`${days}×/wk fatigue cap`); }
  if (ageB === 'older_55_plus' || ageB === 'teen_13_17') {
    recCount = Math.min(5, recCount);
    countFactors.push(ageB === 'older_55_plus' ? '55+ joint recovery' : 'Youth movement quality');
  }
  const activeRehabCount = (typeof state !== 'undefined' && state.rehabExcludes) ? Object.values(state.rehabExcludes).filter(Boolean).length : 0;
  if (activeRehabCount >= 2) { recCount = Math.min(5, recCount); countFactors.push('Rehab load cap'); }
  recCount = Math.max(4, Math.min(7, recCount));

  const isAutoCount = !p.exercisesPerDay || p.exercisesPerDay === 'auto';
  const effectiveCount = isAutoCount ? recCount : Math.max(3, Math.min(8, Number(p.exercisesPerDay) || recCount));
  const totalHardSets = effectiveCount * adjSets;
  const expLabel = exp === 'beginner' ? 'Beginner' : exp === 'advanced' ? 'Advanced' : 'Intermediate';
  const sessionVolNote = `${effectiveCount} exercises × ${adjSets} sets = ${totalHardSets} hard sets (${expLabel}, ${days}×/wk)`;
  const countRationale = `ACSM / NSCA / ISSN optimal: ${recCount} moves × ${adjSets} sets (${recCount * adjSets} quality sets, ~${Math.round((recCount * adjSets * (base.restSecs + 40)) / 60)} min) — tuned for ${countFactors.join(' · ')} to maximize stimulus without junk volume.`;

  return { ...base, sets: adjSets, calTarget, proTarget, recommendedCount: recCount, effectiveCount, isAutoCount, sessionVolNote, countRationale, currentWeightLb: wt, experience: exp, daysPerWeek: days };
}

// NSCA RAMP sequence using singular, separate warm-up exercises matched to today's individual muscle groups
function pickFreshWarmup(area) {
  const pool = WARMUP_BY_AREA[area] || [];
  if (!pool.length) return null;
  const recent = Array.isArray(state.recentWarmupIds) ? state.recentWarmupIds : [];
  const fresh = pool.filter(w => !recent.includes(w.id));
  const usePool = fresh.length ? fresh : pool;
  // Deterministic-per-session pick seeded by workoutLogCount so it stays stable during a workout & rotates on next session
  const idx = ((Number(state.workoutLogCount) || 0) + area.length + (Number(state.wuRotateSeed) || 0)) % usePool.length;
  return usePool[idx];
}

function getWarmupsForWorkout(exercises) {
  const seen = new Set();
  const list = [];
  const add = (w) => { if (w && !seen.has(w.id)) { seen.add(w.id); list.push(w); } };
  add(pickFreshWarmup('General'));

  const usedAreas = new Set();
  (exercises || []).forEach(ex => {
    if (ex.group === 'Legs') usedAreas.add('Legs');
    if (/glute|rdl|deadlift|lunge|split squat|hip thrust|kickback|pull-through/i.test(ex.name || '')) usedAreas.add('Glutes');
    if (/chest|bench|push-up|pushup|fly|incline|pec deck/i.test(ex.name || '')) usedAreas.add('Chest');
    if (/shoulder|overhead|pike|ohp|lateral|arnold|halo/i.test(ex.name || '')) usedAreas.add('Shoulders');
    if (/row|lat pull|pulldown|superman|y-t-w|face pull|shrug/i.test(ex.name || '')) usedAreas.add('Back');
    if (/curl|dip|tricep|skull/i.test(ex.name || '')) usedAreas.add('Arms');
    if (ex.group === 'Core') usedAreas.add('Core');
  });
  usedAreas.forEach(a => add(pickFreshWarmup(a)));

  const goalKey = state.fitnessPrefs?.goalKey || 'gain_weight';
  const firstWeighted = (exercises || []).find(ex => ex.equipment && ex.equipment !== 'bodyweight');
  if (firstWeighted && ['gain_weight', 'build_muscle', 'strength'].includes(goalKey)) {
    add({
      id: 'wu-ramp',
      phase: 'Potentiate',
      name: `Ramp-Up Sets: ${firstWeighted.name}`,
      time: '1–2 × 6–8 reps',
      fig: getMoveFigKey(firstWeighted),
      group: firstWeighted.group,
      desc: 'Do 1–2 easy sets at ~40–60% of your working weight to rehearse form before working sets.'
    });
  }
  return list;
}

const ALL_EQUIPMENT = [
  { id: 'bodyweight', label: 'Bodyweight' },
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'bench', label: 'Bench' },
  { id: 'cables', label: 'Cable Station' },
  { id: 'machines', label: 'Machines' },
  { id: 'smith', label: 'Smith Machine' },
  { id: 'barbell', label: 'Barbell & Rack' }
];

const GYM_PROFILES = {
  home_bodyweight: { label: 'Home (Bodyweight Only)', eq: ['bodyweight'], mode: 'bodyweight', note: 'Zero gear needed.' },
  home_db: { label: 'Home (Dumbbells + Bench)', eq: ['bodyweight', 'dumbbells', 'bench'], mode: 'dumbbells', note: 'Great for home progressive overload.' },
  budget_gym: { label: 'Budget / Planet Fitness Style', eq: ['bodyweight', 'dumbbells', 'bench', 'cables', 'machines', 'smith'], mode: 'gym', note: 'Smith, cables & machines — no free barbell rack.' },
  hotel_travel: { label: 'Hotel / Travel Gym', eq: ['bodyweight', 'dumbbells', 'cables'], mode: 'dumbbells', note: 'Compact gear for away days.' },
  full_gym: { label: 'Full Commercial Gym', eq: ['bodyweight', 'dumbbells', 'bench', 'cables', 'machines', 'smith', 'barbell'], mode: 'gym', note: 'Unlocks barbell compounds & all machines.' },
  custom: { label: 'Custom Equipment Checklist', eq: null, mode: 'gym', note: 'Check the exact pieces your gym has.' }
};

function getActiveEquipmentList(prefs) {
  const gk = prefs?.gymKey || 'home_bodyweight';
  if (gk === 'custom') {
    const list = Array.isArray(prefs.customEquipment) && prefs.customEquipment.length ? prefs.customEquipment : ['bodyweight'];
    return list;
  }
  const prof = GYM_PROFILES[gk] || GYM_PROFILES.home_bodyweight;
  return prof.eq || ['bodyweight'];
}

const WORKOUT_PRESETS = {
  full_body: { label: 'Full Body Round-Robin', groups: ['Legs', 'Push', 'Pull', 'Core'], count: null },
  upper: { label: 'Upper Body Focus', groups: ['Push', 'Pull', 'Core'], count: 6 },
  lower_core: { label: 'Lower & Core', groups: ['Legs', 'Core'], count: 5 },
  quick_10: { label: 'Quick 10-Min Boost', groups: ['Legs', 'Push', 'Pull', 'Core'], count: 4 },
  core_posture: { label: 'Core & Posture', groups: ['Pull', 'Core'], count: 4 }
};

const WARMUP_MOVES = [
  { id: 'wu-march', name: 'March in Place + Arm Swings', time: '60 sec', fig: 'lunge', desc: 'Lift knees gently and swing arms to wake up blood flow and joints.' },
  { id: 'wu-shoulders', name: 'Shoulder Circles & Chest Open', time: '45 sec', fig: 'pull', desc: 'Slow big circles backward, opening your chest without shrugging.' },
  { id: 'wu-hip', name: 'Hip Hinges / Good Mornings', time: '10 reps', fig: 'squat', desc: 'Soft knees, push hips straight back with a flat spine to warm hamstrings.' },
  { id: 'wu-reach', name: 'Overhead Side Reaches', time: '45 sec', fig: 'carry', desc: 'Alternate gentle overhead reaches to lengthen ribs and wake up posture.' }
];

const STRETCH_MOVES = [
  { id: 'st-neck', name: 'Neck & Shoulder Rolls', secs: 60, fig: 'pull', desc: 'Drop ears gently side to side, then slow backward shoulder rolls.' },
  { id: 'st-hip', name: 'Standing Hip Flexor Stretch', secs: 45, fig: 'lunge', desc: 'Step one foot back, softly tuck pelvis, breathe into the front of your hip.' },
  { id: 'st-chest', name: 'Doorway Chest Opener', secs: 45, fig: 'pushup', desc: 'Rest forearms on frame, lean forward gently to release desk posture.' },
  { id: 'st-child', name: "Child's Pose Breathing", secs: 90, fig: 'bridge', desc: 'Sit hips toward heels, walk hands forward, exhale slowly.' }
];

function isExerciseSafe(ex) {
  const rx = state.rehabExcludes || {};
  const n = (ex.name || '').toLowerCase();
  if (rx.achilles && (n.includes('calf') || n.includes('lunge'))) return false;
  if (rx.knee && (n.includes('squat') || n.includes('lunge') || n.includes('leg press'))) return false;
  if (rx.back && (n.includes('deadlift') || n.includes('superman') || n.includes('rdl'))) return false;
  if (rx.shoulder && (n.includes('overhead') || n.includes('pike') || n.includes('dip'))) return false;
  return true;
}

function getAllowedPool(prefs) {
  const allowed = getActiveEquipmentList(prefs);
  return EXERCISE_DB.filter(ex => allowed.includes(ex.equipment) && isExerciseSafe(ex));
}

function getEffectiveSets(ex) {
  const base = ex.sets || getGoalSpec().sets || 3;
  let sets = base;
  if (state.workoutCoach?.deloadActive) sets = Math.max(2, sets - 1);
  if (state.workoutCheckinMood === 'Low Battery') return Math.max(1, Math.min(2, sets));
  if (state.sleepHoursBand === 'low') return Math.max(2, sets - 1);
  return sets;
}

/* ---------------- SMART PERSONAL TRAINER AUTOMATION ---------------- */
function parseRepRange(repStr) {
  const s = String(repStr || '').trim();
  const m = s.match(/(\d+)\s*[–\-]\s*(\d+)/);
  if (m) return { min: Number(m[1]), max: Number(m[2]) };
  const single = s.match(/(\d+)/);
  if (single) { const n = Number(single[1]); return { min: n, max: n }; }
  return { min: 8, max: 12 };
}

function isLowerOrBarbellMove(ex) {
  return ex?.equipment === 'barbell' || ex?.equipment === 'machines' || /squat|deadlift|rdl|leg press|lunge|bridge/i.test(ex?.name || '');
}

function roundToInc(val, inc = 2.5) {
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.round(val / inc) * inc;
}

function getExerciseBestPR(exId) {
  const hist = state.exPerfHistory?.[exId];
  if (!Array.isArray(hist) || !hist.length) return null;
  let best = null;
  hist.forEach(h => {
    const w = Number(h.topW) || 0;
    const r = Number(h.topR) || 0;
    if (!best || w > best.w || (w === best.w && r > best.r)) best = { w, r, date: h.date };
  });
  return (best && (best.w > 0 || best.r > 0)) ? best : null;
}

function getSmartExRecommendation(ex) {
  if (!state.workoutCoach?.autoProgress) return null;
  const hist = state.exPerfHistory?.[ex.id];
  if (!Array.isArray(hist) || !hist.length) return null;
  const last = hist[hist.length - 1];
  const pr = getExerciseBestPR(ex.id);
  const gSpec = getGoalSpec();
  const { min, max } = parseRepRange(ex.reps || gSpec.reps);
  const inc = isLowerOrBarbellMove(ex) ? 5 : 2.5;
  const isBW = ex.equipment === 'bodyweight' || !Number(last.topW);

  // Deload or low-energy day overrides progression push
  if (state.workoutCoach?.deloadActive) {
    const dw = isBW ? 0 : Math.max(5, roundToInc(Number(last.topW) * 0.85, 2.5));
    return {
      action: 'deload',
      label: isBW ? `Deload: ${min} easy reps` : `Deload: ${dw} lb × ${min}`,
      weight: isBW ? '' : String(dw),
      reason: 'Lighter week to dissipate fatigue and come back stronger.',
      asym: false, pr
    };
  }
  if (state.workoutCheckinMood === 'Low Battery' || state.sleepHoursBand === 'low' || state.workoutCoach?.lastEffort === 'Wiped Out') {
    const holdW = isBW ? 0 : Number(last.topW);
    return {
      action: 'hold',
      label: isBW ? `Hold: ${Math.max(min, Number(last.topR) || min)} reps` : `Hold: ${holdW} lb × ${Math.max(min, Number(last.topR) || min)}`,
      weight: isBW ? '' : String(holdW),
      reason: 'Keeping today steady to match your current recovery.',
      asym: !!last.asym, pr
    };
  }

  const allHitMax = Array.isArray(last.sets) && last.sets.length > 0 && last.sets.every(s => {
    if (last.uni) {
      const lr = Number(s.lr) || 0, rr = Number(s.rr) || 0;
      return (lr >= max && rr >= max) || (lr >= max && rr === 0) || (rr >= max && lr === 0);
    }
    return (Number(s.r) || 0) >= max;
  });
  const anyBelowMin = Array.isArray(last.sets) && last.sets.length > 0 && last.sets.some(s => {
    if (last.uni) {
      const lr = Number(s.lr) || 0, rr = Number(s.rr) || 0;
      return (lr > 0 && lr < min) || (rr > 0 && rr < min);
    }
    const r = Number(s.r) || 0;
    return r > 0 && r < min;
  });

  if (allHitMax && last.effort !== 'Hard') {
    if (isBW) {
      const nextR = (Number(last.topR) || max) + 1;
      return { action: 'up', label: `Up: ${nextR} reps`, weight: '', reason: 'Hit top of rep range last session — add +1 rep or hold weight.', asym: !!last.asym, pr };
    }
    const nextW = roundToInc(Number(last.topW) + inc, 2.5);
    return { action: 'up', label: `Up: ${nextW} lb × ${min}`, weight: String(nextW), reason: `Hit ${max}+ reps cleanly last time (+${inc} lb double progression).`, asym: !!last.asym, pr };
  }
  if (anyBelowMin) {
    if (isBW) {
      return { action: 'hold', label: `Steady: ${min} clean reps`, weight: '', reason: 'Build solid reps at the bottom of your range first.', asym: !!last.asym, pr };
    }
    const easeW = last.effort === 'Wiped Out' ? Math.max(5, roundToInc(Number(last.topW) * 0.95, 2.5)) : Number(last.topW);
    return { action: easeW < Number(last.topW) ? 'ease' : 'hold', label: `Target: ${easeW} lb × ${min}`, weight: String(easeW), reason: easeW < Number(last.topW) ? 'Ease load slightly to stay crisp inside your target range.' : `Aim to reach ${min}+ reps on every set before adding weight.`, asym: !!last.asym, pr };
  }
  const targetR = Math.min(max, (Number(last.topR) || min) + 1);
  return {
    action: 'build',
    label: isBW ? `Next: ${targetR} reps` : `Next: ${last.topW} lb × ${targetR}`,
    weight: isBW ? '' : String(last.topW),
    reason: 'Keep the same weight and push for +1 clean rep per set.',
    asym: !!last.asym, pr
  };
}

function getSmartNextPreset(currentPreset) {
  const cur = currentPreset || state.workoutPreset || 'full_body';
  if (cur === 'upper') return 'lower_core';
  if (cur === 'lower_core') return 'upper';
  return 'full_body';
}

function getWorkoutReadinessInsight() {
  const c = state.workoutCoach || {};
  // Check deload auto-expiry (7 days)
  if (c.deloadActive && c.deloadStartedAt) {
    const days = (Date.now() - new Date(c.deloadStartedAt).getTime()) / 86400000;
    if (days >= 7) {
      c.deloadActive = false;
      c.deloadStartedAt = '';
      c.sessionsSinceDeload = 0;
    }
  }
  if (c.deloadActive) {
    return { kind: 'deload_active', text: 'Deload week active — volume trimmed 1 set & loads ~15% lighter.', cta: 'End Deload', action: 'end_deload' };
  }
  const readyUpCount = (state.currentWorkout || []).filter(ex => getSmartExRecommendation(ex)?.action === 'up').length;
  if (c.autoDeload && (Number(c.sessionsSinceDeload) || 0) >= 12) {
    return { kind: 'deload_suggest', text: `${c.sessionsSinceDeload} sessions since your last deload — time for a lighter week?`, cta: 'Start Deload', action: 'start_deload' };
  }
  if (state.sleepHoursBand === 'low' || state.workoutCheckinMood === 'Low Battery' || c.lastEffort === 'Wiped Out') {
    return { kind: 'recovery', text: 'Auto-scaled volume down today to match your recovery signals.', cta: 'Keep Gentle', action: 'none' };
  }
  if (c.lastSessionIso && c.lastPreset && c.lastPreset === state.workoutPreset && state.workoutPreset !== 'full_body') {
    const hrs = (Date.now() - new Date(c.lastSessionIso).getTime()) / 3600000;
    if (hrs < 30) {
      const nextP = getSmartNextPreset(state.workoutPreset);
      return { kind: 'rotate', text: `Trained ${WORKOUT_PRESETS[state.workoutPreset]?.label || 'this split'} recently — switch to ${WORKOUT_PRESETS[nextP]?.label}?`, cta: 'Rotate', action: `rotate:${nextP}` };
    }
  }
  const bCtx = typeof getBrainContext === 'function' ? getBrainContext() : null;
  if (bCtx && bCtx.work.isPreShiftWindow && bCtx.work.hoursToShift <= 1.5) {
    return { kind: 'shift', text: `Shift in ${bCtx.work.hoursToShift}h (leave ${bCtx.work.leaveTime}) — try a quick 5-Min session instead of a full lift.`, cta: '5-Min', action: 'mvm' };
  }
  if (readyUpCount > 0) {
    return { kind: 'progress', text: `${readyUpCount} move${readyUpCount > 1 ? 's are' : ' is'} ready to bump weight or reps today.`, cta: '', action: 'none' };
  }
  return null;
}

function getBodyTrendCoaching() {
  const entries = (state.bodyProgress || []).filter(x => Number(x.weight) > 0);
  if (entries.length < 2) return null;
  const recent = entries.slice(-3);
  const first = Number(recent[0].weight);
  const last = Number(recent[recent.length - 1].weight);
  const diff = Number((last - first).toFixed(1));
  const goal = state.fitnessPrefs?.goalKey || 'gain_weight';

  if (goal === 'gain_weight' || goal === 'build_muscle') {
    if (diff < 0.3) return { status: 'adjust', text: `Weight trend is flat (${diff >= 0 ? '+' : ''}${diff} lb over last ${recent.length} logs). Consider +150 kcal/day to fuel growth.`, delta: 150 };
    if (diff > 3) return { status: 'adjust', text: `Gaining quickly (+${diff} lb over last ${recent.length} logs). Trim -100 kcal/day for leaner gains if you want.`, delta: -100 };
    return { status: 'good', text: `Right on pace (+${diff} lb over last ${recent.length} logs). Keep protein and sets steady.`, delta: 0 };
  }
  if (goal === 'lose_fat') {
    if (diff > -0.3) return { status: 'adjust', text: `Weight trend held steady (${diff >= 0 ? '+' : ''}${diff} lb over last ${recent.length} logs). Consider -150 kcal/day or a 10-min daily walk.`, delta: -150 };
    if (diff < -4) return { status: 'adjust', text: `Dropping fast (${diff} lb over last ${recent.length} logs). Add +150 kcal/day to protect muscle & energy.`, delta: 150 };
    return { status: 'good', text: `Steady pace (${diff} lb over last ${recent.length} logs). Keep your routine consistent.`, delta: 0 };
  }
  return { status: 'good', text: `Weight steady (${diff >= 0 ? '+' : ''}${diff} lb over last ${recent.length} logs) — great for ${getGoalSpec().label.toLowerCase()}.`, delta: 0 };
}

function recordCompletedSessionToCoach(effortLabel) {
  if (!state.exPerfHistory) state.exPerfHistory = {};
  if (!state.exCompletions) state.exCompletions = {};
  if (!state.workoutCoach) state.workoutCoach = { ...DEFAULT_STATE.workoutCoach };

  const nowIso = new Date().toISOString();
  const dateStr = new Date().toLocaleDateString();
  let prs = 0;
  let readyNext = 0;

  (state.currentWorkout || []).forEach(ex => {
    const checks = ensureCheckoffs(ex);
    const logs = ensureSetLogs(ex);
    const anyDone = checks.some(Boolean);
    const uni = isUnilateralExercise(ex);
    let topW = 0, topR = 0, asym = false;
    const cleaned = [];

    logs.forEach((sl, si) => {
      if (!sl) return;
      if (uni) {
        const lw = Number(sl.lw) || 0, lr = Number(sl.lr) || 0;
        const rw = Number(sl.rw) || 0, rr = Number(sl.rr) || 0;
        if (lw || lr || rw || rr) {
          topW = Math.max(topW, lw, rw);
          topR = Math.max(topR, lr, rr);
          if (lw > 0 && rw > 0 && lw !== rw) asym = true;
          if (lr > 0 && rr > 0 && Math.abs(lr - rr) >= 2) asym = true;
          cleaned.push({ lw, lr, rw, rr });
        }
      } else {
        const w = Number(sl.w) || 0, r = Number(sl.r) || 0;
        if (w || r || checks[si]) {
          topW = Math.max(topW, w);
          topR = Math.max(topR, r);
          cleaned.push({ w, r });
        }
      }
    });

    if (anyDone) {
      state.exCompletions[ex.id] = (state.exCompletions[ex.id] || 0) + 1;
    }
    if (cleaned.length) {
      const prevPR = getExerciseBestPR(ex.id);
      if (topW > 0 && (!prevPR || topW > prevPR.w || (topW === prevPR.w && topR > prevPR.r))) {
        prs++;
      }
      if (!Array.isArray(state.exPerfHistory[ex.id])) state.exPerfHistory[ex.id] = [];
      state.exPerfHistory[ex.id].push({ date: dateStr, iso: nowIso, topW, topR, sets: cleaned, uni, asym, effort: effortLabel || '' });
      if (state.exPerfHistory[ex.id].length > 20) state.exPerfHistory[ex.id].shift();
      const rec = getSmartExRecommendation(ex);
      if (rec?.action === 'up') readyNext++;
    }
  });

  // Remember recent exercises & warm-ups so future sessions stay fresh
  const doneIds = (state.currentWorkout || []).map(ex => ex.id);
  state.recentWorkoutIds = [...new Set([...doneIds, ...(state.recentWorkoutIds || [])])].slice(0, 18);
  const doneWuIds = getWarmupsForWorkout(state.currentWorkout || []).map(w => w.id).filter(id => id !== 'wu-ramp');
  state.recentWarmupIds = [...new Set([...doneWuIds, ...(state.recentWarmupIds || [])])].slice(0, 16);
  state.wuRotateSeed = (Number(state.wuRotateSeed) || 0) + 1;
  state.workoutCoach.lastEffort = effortLabel || '';
  state.workoutCoach.lastSessionIso = nowIso;
  state.workoutCoach.lastPreset = state.workoutPreset;
  if (!state.workoutCoach.deloadActive) {
    state.workoutCoach.sessionsSinceDeload = (Number(state.workoutCoach.sessionsSinceDeload) || 0) + 1;
  }
  return { prs, readyNext };
}

/* Simple, crisp inline SVG movement visuals (dark-mode friendly, zero external files) */
function isUnilateralExercise(ex) {
  const s = `${ex?.name || ''} ${ex?.reps || ''}`.toLowerCase();
  return /\/ ?(side|leg|arm)|one-arm|single-leg|single leg|split squat|lunge|bird dog|dead bug|pallof/.test(s);
}

function getCurrentBodyWeightLb() {
  const prefW = Number(state.fitnessPrefs?.currentWeightLb);
  if (Number.isFinite(prefW) && prefW >= 60 && prefW <= 500) {
    return String(Number(prefW.toFixed(1)));
  }
  const entries = (state.bodyProgress || []).filter(x => Number(x.weight) >= 60 && Number(x.weight) <= 500);
  if (entries.length) {
    return String(Number(Number(entries[entries.length - 1].weight).toFixed(1)));
  }
  return '';
}

function ensureSetLogs(ex) {
  if (!state.setLogs) state.setLogs = {};
  const count = getEffectiveSets(ex);
  const uni = isUnilateralExercise(ex);
  const isBwEx = ex?.equipment === 'bodyweight';
  const curBw = isBwEx ? getCurrentBodyWeightLb() : '';
  let arr = state.setLogs[ex.id];
  if (!Array.isArray(arr)) arr = [];
  while (arr.length < count) {
    arr.push(uni ? { lw: curBw, lr: '', rw: curBw, rr: '' } : { w: curBw, r: '' });
  }
  if (arr.length > count) arr = arr.slice(0, count);
  if (curBw) {
    arr.forEach(sl => {
      if (uni) {
        if (!sl.lw || /^(bw|body\s*weight)$/i.test(String(sl.lw).trim())) sl.lw = curBw;
        if (!sl.rw || /^(bw|body\s*weight)$/i.test(String(sl.rw).trim())) sl.rw = curBw;
      } else {
        if (!sl.w || /^(bw|body\s*weight)$/i.test(String(sl.w).trim())) sl.w = curBw;
      }
    });
  }
  state.setLogs[ex.id] = arr;
  return arr;
}

function getLastSetLogSummary(ex) {
  const logs = state.setLogs && state.setLogs[ex.id];
  if (!Array.isArray(logs)) return '';
  const uni = isUnilateralExercise(ex);
  for (let i = logs.length - 1; i >= 0; i--) {
    const l = logs[i] || {};
    if (uni) {
      if (l.lw || l.lr || l.rw || l.rr) return `L ${l.lw || '—'}×${l.lr || '—'} · R ${l.rw || '—'}×${l.rr || '—'}`;
    } else if (l.w || l.r) {
      return `${l.w || 'BW'}×${l.r || '—'}`;
    }
  }
  return '';
}

function isUnilateralWarmup(w) {
  const s = `${w?.name || ''} ${w?.time || ''} ${w?.desc || ''}`.toLowerCase();
  return /\/ ?(side|leg|arm)|one-arm|single-leg|single leg|split squat|lunge|leg swing|bird dog|dead bug/.test(s);
}

function ensureWarmupLogs(w) {
  if (!state.warmupLogs) state.warmupLogs = {};
  const count = w.id === 'wu-ramp' ? 2 : 1;
  const uni = isUnilateralWarmup(w);
  let arr = state.warmupLogs[w.id];
  if (!Array.isArray(arr)) arr = [];
  while (arr.length < count) arr.push(uni ? { lw: '', lr: '', rw: '', rr: '' } : { w: '', r: '' });
  if (arr.length > count) arr = arr.slice(0, count);
  state.warmupLogs[w.id] = arr;
  return arr;
}

function getWarmupLogSummary(w) {
  const logs = state.warmupLogs && state.warmupLogs[w.id];
  if (!Array.isArray(logs)) return '';
  const uni = isUnilateralWarmup(w);
  for (let i = logs.length - 1; i >= 0; i--) {
    const l = logs[i] || {};
    if (uni) {
      if (l.lw || l.lr || l.rw || l.rr) return `L ${l.lw || '—'}×${l.lr || '—'} · R ${l.rw || '—'}×${l.rr || '—'}`;
    } else if (l.w || l.r) {
      return `${l.w ? l.w + '×' : ''}${l.r || '—'}`;
    }
  }
  return '';
}

function getMoveFigKey(ex) {
  const n = (ex.name || '').toLowerCase();
  if (ex.fig) return ex.fig;
  if (n.includes('squat') || n.includes('leg press') || n.includes('deadlift') || n.includes('rdl')) return 'squat';
  if (n.includes('lunge') || n.includes('calf')) return 'lunge';
  if (n.includes('bridge')) return 'bridge';
  if (n.includes('push') || n.includes('press') || n.includes('dip')) return 'pushup';
  if (n.includes('plank')) return 'plank';
  if (n.includes('bug') || n.includes('bird') || n.includes('superman')) return 'bridge';
  if (n.includes('row') || n.includes('pull') || n.includes('y-t-w') || n.includes('curl')) return 'pull';
  return 'carry';
}

function renderMoveSVG(key) {
  const c = 'stroke-calm-600 dark:stroke-sky-300';
  const fill = 'fill-calm-600 dark:fill-sky-300';
  const shapes = {
    squat: `<circle cx="32" cy="14" r="5" class="${fill}"/><path d="M32 19 L28 34 L18 42 L22 55 M28 34 L40 42 L38 55 M28 24 L42 28" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="${c}"/>`,
    lunge: `<circle cx="30" cy="13" r="5" class="${fill}"/><path d="M30 18 L30 33 L42 40 L44 55 M30 33 L20 46 L12 52 M30 23 L40 28 M30 23 L22 29" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="${c}"/>`,
    bridge: `<circle cx="14" cy="44" r="4.5" class="${fill}"/><path d="M18 46 L36 33 L49 48 L49 55 M26 42 L22 52" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="${c}"/><line x1="8" y1="55" x2="56" y2="55" stroke-width="2" class="stroke-slate-300 dark:stroke-slate-600"/>`,
    pushup: `<circle cx="15" cy="30" r="4.5" class="${fill}"/><path d="M18 33 L49 48 M22 36 L20 52 M49 48 L52 53" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="${c}"/><line x1="8" y1="54" x2="56" y2="54" stroke-width="2" class="stroke-slate-300 dark:stroke-slate-600"/>`,
    plank: `<circle cx="14" cy="34" r="4.5" class="${fill}"/><path d="M18 37 L50 44 M21 38 L21 52 L14 52 M50 44 L51 52" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="${c}"/><line x1="8" y1="54" x2="56" y2="54" stroke-width="2" class="stroke-slate-300 dark:stroke-slate-600"/>`,
    pull: `<circle cx="32" cy="14" r="5" class="${fill}"/><path d="M32 19 L32 37 L24 54 M32 37 L40 54 M32 23 L19 16 M32 23 L45 16" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="${c}"/>`,
    carry: `<circle cx="32" cy="13" r="5" class="${fill}"/><path d="M32 18 L32 37 L26 55 M32 37 L38 55 M32 23 L22 34 M32 23 L42 34" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="${c}"/><rect x="19" y="33" width="6" height="5" rx="1.5" class="${fill}"/><rect x="39" y="33" width="6" height="5" rx="1.5" class="${fill}"/>`
  };
  const animCls = shapes[key] ? `mv-${key}` : 'mv-carry';
  return `<div class="w-14 h-14 rounded-xl surface-muted flex items-center justify-center shrink-0 overflow-hidden"><svg viewBox="0 0 64 64" class="w-11 h-11" aria-hidden="true"><g class="mv-anim ${animCls}">${shapes[key] || shapes.carry}</g></svg></div>`;
}

function getFormVideoUrl(name, kind = 'exercise') {
  const clean = String(name || '').replace(/^Ramp-Up Sets:\s*/i, '').trim();
  const suffix = kind === 'stretch' ? 'stretch proper form demo' : kind === 'warmup' ? 'dynamic warmup form' : 'proper form tutorial short';
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(clean + ' ' + suffix)}`;
}

/* Round-Robin Workout Generator (strictly honors equipment, preset, rehab exclusions & groups) */
function isTimedExercise(ex) {
  if (!ex) return false;
  const dbMatch = EXERCISE_DB.find(x => x.id === ex.id);
  const repStr = String(ex.reps || dbMatch?.reps || '');
  const dbRepStr = String(dbMatch?.reps || '');
  const nameStr = String(ex.name || '');
  return /\b(sec|secs|second|seconds|min|mins|minute|minutes)\b/i.test(repStr)
    || /\b(sec|secs|second|seconds|min|mins|minute|minutes)\b/i.test(dbRepStr)
    || /\b(plank|wall sit|hollow body|superman|dead hang|farmer carry|suitcase carry|isometric|hold)\b/i.test(nameStr);
}

function getTimedSeconds(ex) {
  if (!ex) return 30;
  const dbMatch = EXERCISE_DB.find(x => x.id === ex.id);
  const src = /\b(sec|min)/i.test(String(ex.reps || '')) ? String(ex.reps) : String(dbMatch?.reps || ex.reps || '');
  const minRange = src.match(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)/i);
  if (minRange) return Math.max(10, Math.round(((Number(minRange[1]) + Number(minRange[2])) / 2) * 60));
  const minSingle = src.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)/i);
  if (minSingle) return Math.max(10, Math.round(Number(minSingle[1]) * 60));
  const secRange = src.match(/(\d+)\s*[–-]\s*(\d+)\s*(?:sec|secs|second|seconds)/i);
  if (secRange) return Math.max(10, Math.round(((Number(secRange[1]) + Number(secRange[2])) / 2) / 5) * 5);
  const secSingle = src.match(/(\d+)\s*(?:sec|secs|second|seconds)/i);
  if (secSingle) return Math.max(10, Number(secSingle[1]));
  return 30;
}

function getDisplayReps(ex) {
  if (!ex) return '';
  if (isTimedExercise(ex) && !/\b(sec|min)/i.test(String(ex.reps || ''))) {
    const dbMatch = EXERCISE_DB.find(x => x.id === ex.id);
    if (dbMatch && /\b(sec|min)/i.test(String(dbMatch.reps || ''))) return dbMatch.reps;
    return `${getTimedSeconds(ex)} sec`;
  }
  return ex.reps || '';
}

function formatHoldTime(secs) {
  const s = Math.max(0, Math.round(Number(secs) || 0));
  if (s >= 60) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return `${s}s`;
}

let exTimerInterval = null;
let exTimer = { exId: '', secondsLeft: 0, total: 30, running: false };

function stopExTimer() {
  if (exTimerInterval) { clearInterval(exTimerInterval); exTimerInterval = null; }
  exTimer.running = false;
}

function toggleExTimer(exId) {
  const ex = (state.currentWorkout || []).find(x => x.id === exId);
  if (!ex) return;
  if (exTimer.running && exTimer.exId === exId) {
    stopExTimer();
    if (state.activeTab === 'workout') render();
    return;
  }
  stopExTimer();
  const defaultSec = getTimedSeconds(ex);
  if (exTimer.exId !== exId || exTimer.secondsLeft <= 0) {
    exTimer.exId = exId;
    exTimer.total = defaultSec;
    exTimer.secondsLeft = defaultSec;
  }
  exTimer.running = true;
  if (state.activeTab === 'workout') render();
  exTimerInterval = setInterval(() => {
    if (!exTimer.running) return;
    exTimer.secondsLeft--;
    const el = document.getElementById(`ex-timer-secs-${exId}`);
    const bar = document.getElementById(`ex-timer-bar-${exId}`);
    if (el) el.textContent = formatHoldTime(exTimer.secondsLeft);
    if (bar) bar.style.width = `${Math.max(0, Math.round((exTimer.secondsLeft / Math.max(1, exTimer.total)) * 100))}%`;
    if (exTimer.secondsLeft <= 0) {
      const held = exTimer.total;
      stopExTimer();
      exTimer.secondsLeft = exTimer.total;
      playChime();
      const targetEx = (state.currentWorkout || []).find(x => x.id === exId);
      if (targetEx) {
        const checks = ensureCheckoffs(targetEx);
        const logs = ensureSetLogs(targetEx);
        const nextIdx = checks.findIndex(c => !c);
        if (nextIdx >= 0) {
          checks[nextIdx] = true;
          const uni = isUnilateralExercise(targetEx);
          if (logs[nextIdx]) {
            if (uni) {
              if (!logs[nextIdx].lr) logs[nextIdx].lr = `${held}s`;
              if (!logs[nextIdx].rr) logs[nextIdx].rr = `${held}s`;
            } else if (!logs[nextIdx].r) {
              logs[nextIdx].r = `${held}s`;
            }
          }
          addXP(4, `${targetEx.name} (${held}s hold) — Set ${nextIdx + 1} done!`);
          startRestTimer(getGoalSpec().restSecs || 60);
        } else {
          showToast(`${targetEx.name} (${held}s hold) complete!`);
        }
      }
      if (state.activeTab === 'workout') render();
    }
  }, 1000);
}

function adjustExTimer(exId, delta) {
  const ex = (state.currentWorkout || []).find(x => x.id === exId);
  if (!ex) return;
  const base = exTimer.exId === exId ? (exTimer.total || getTimedSeconds(ex)) : getTimedSeconds(ex);
  const next = Math.max(10, Math.min(300, base + delta));
  stopExTimer();
  exTimer = { exId, total: next, secondsLeft: next, running: false };
  if (state.activeTab === 'workout') render();
}

function resetExTimer(exId) {
  const ex = (state.currentWorkout || []).find(x => x.id === exId);
  if (!ex) return;
  const def = exTimer.exId === exId && exTimer.total ? exTimer.total : getTimedSeconds(ex);
  stopExTimer();
  exTimer = { exId, total: def, secondsLeft: def, running: false };
  if (state.activeTab === 'workout') render();
}

function generateWorkoutRoundRobin(prefs, presetKey, opts = {}) {
  const pKey = presetKey || state.workoutPreset || 'full_body';
  const preset = WORKOUT_PRESETS[pKey] || WORKOUT_PRESETS.full_body;
  const eq = prefs.equipment || 'bodyweight';
  const groups = preset.groups || prefs.groups || ['Legs', 'Push', 'Pull', 'Core'];
  const gSpecForCount = getPersonalizedTargets(prefs);
  const target = preset.count ? preset.count : gSpecForCount.effectiveCount;
  const pool = getAllowedPool(prefs);
  const fallbackPool = pool.length ? pool : EXERCISE_DB.filter(ex => eq === 'bodyweight' ? ex.equipment === 'bodyweight' : true);

  const gk = prefs.gymKey || 'home_bodyweight';
  const rankMap = {
    full_gym: { barbell: 7, smith: 6, machines: 5, cables: 4, bench: 3, dumbbells: 2, bodyweight: 1 },
    budget_gym: { smith: 6, machines: 5, cables: 4, bench: 3, dumbbells: 2, bodyweight: 1, barbell: 0 },
    home_db: { bench: 4, dumbbells: 3, bodyweight: 1 },
    hotel_travel: { cables: 4, dumbbells: 3, bodyweight: 1 },
    home_bodyweight: { bodyweight: 1 },
    custom: { barbell: 6, smith: 5, machines: 4, cables: 4, bench: 3, dumbbells: 2, bodyweight: 1 }
  };
  const ranks = rankMap[gk] || rankMap.custom;
  const goalKey = prefs.goalKey || 'gain_weight';
  const nMode = state.workoutCoach?.noveltyMode || 'balanced';
  const isShuffle = !!opts.shuffle;
  const excludeSet = new Set(Array.isArray(opts.excludeIds) ? opts.excludeIds : []);
  const recentSet = new Set(Array.isArray(state.recentWorkoutIds) ? state.recentWorkoutIds : []);

  const isCompound = (ex) => /squat|press|row|deadlift|lunge|bridge|pull/i.test(ex.name);
  const isMobilityFriendly = (ex) => ex.equipment === 'bodyweight' || ex.equipment === 'cables' || ex.equipment === 'dumbbells' || /stretch|mobility|bird|bug|bridge|plank|hinge|split/i.test(ex.name);
  const isDynamic = (ex) => /lunge|step|split|squat|deadlift|row|press|burpee|climb|swing|march|carry|thruster/i.test(ex.name);

  // Score each exercise cleanly so goal changes, swaps, novelty & shuffle all visibly reshape the session
  const scoreExercise = (ex) => {
    let score = (ranks[ex.equipment] || 1) * 0.6;
    const comp = isCompound(ex);

    if (goalKey === 'strength') {
      score += comp ? 4.0 : 0.0;
      if (ex.equipment === 'barbell' || ex.equipment === 'smith') score += 2.0;
    } else if (goalKey === 'build_muscle' || goalKey === 'gain_weight') {
      score += comp ? 2.4 : 0.6;
      if (ex.equipment === 'machines' || ex.equipment === 'cables' || ex.equipment === 'dumbbells') score += 1.2;
    } else if (goalKey === 'lose_fat') {
      score += isDynamic(ex) ? 2.5 : 0.5;
      if (ex.equipment === 'dumbbells' || ex.equipment === 'bodyweight' || ex.equipment === 'cables') score += 1.0;
    } else if (goalKey === 'mobility' || goalKey === 'maintain') {
      score += isMobilityFriendly(ex) ? 3.2 : 0.0;
      if (ex.equipment === 'barbell') score -= 1.8;
    }

    // Respect user swap-aways
    if (state.workoutCoach?.smartSwaps !== false) {
      const swaps = (state.exSwaps && state.exSwaps[ex.id]) || 0;
      score -= swaps * 3.0;
    }

    // Strongly avoid repeating exercises from the immediately preceding workout on Shuffle / Goal change
    if (excludeSet.has(ex.id)) {
      score -= 100;
    } else if (recentSet.has(ex.id)) {
      if (isShuffle || nMode === 'high') score -= 40;
      else if (nMode === 'balanced') score -= 18; // rotates both compounds & accessories
    }

    // Consistent mode keeps frequently completed moves sticky ONLY when not explicitly shuffling
    if (!isShuffle && nMode === 'consistent' && state.workoutCoach?.smartSwaps !== false) {
      const comps = (state.exCompletions && state.exCompletions[ex.id]) || 0;
      score += Math.min(6, comps * 1.2);
    }

    // Real tie-breaking jitter so Shuffle & Goal changes always explore the full 98-move DB
    score += Math.random() * (isShuffle ? 6.5 : (nMode === 'consistent' ? 0.5 : 3.2));
    return score;
  };

  const buckets = {};
  groups.forEach(g => {
    const scored = fallbackPool
      .filter(ex => ex.group === g)
      .map(ex => ({ ex, s: scoreExercise(ex) }))
      .sort((a, b) => b.s - a.s)
      .map(x => x.ex);
    buckets[g] = scored;
  });

  const gSpec = getPersonalizedTargets(prefs);
  const focusList = Array.isArray(prefs.focusAreas) ? prefs.focusAreas.filter(Boolean).slice(0, 2) : [];
  const selected = [];

  // If user picked 1–2 individual focus areas, place fresh matching lifts at the front of the session
  if (focusList.length) {
    const focusMatches = [];
    focusList.forEach(area => {
      const hits = fallbackPool
        .filter(ex => matchesFocusArea(ex, area))
        .map(ex => ({ ex, s: scoreExercise(ex) }))
        .sort((a, b) => b.s - a.s)
        .map(x => x.ex);
      hits.slice(0, 2).forEach(h => {
        if (!focusMatches.some(x => x.id === h.id)) focusMatches.push(h);
      });
    });
    focusMatches.slice(0, Math.min(3, target)).forEach(item => {
      selected.push({ ...item, sets: gSpec.sets, reps: isTimedExercise(item) ? item.reps : gSpec.reps, isFocus: true });
    });
  }

  // Fill remaining slots round-robin across muscle groups so the session stays balanced (never pooled!)
  let round = 0;
  while (selected.length < target && round < 12) {
    for (const g of groups) {
      if (selected.length >= target) break;
      const item = buckets[g] && buckets[g][round];
      if (item && !selected.some(s => s.id === item.id)) {
        const maintSets = focusList.length ? Math.max(2, gSpec.sets - 1) : gSpec.sets;
        selected.push({ ...item, sets: maintSets, reps: isTimedExercise(item) ? item.reps : gSpec.reps, isFocus: false });
      }
    }
    round++;
  }
  return selected;
}

let restInterval = null, stretchInterval = null;
function stopRestTimer() {
  if (restInterval) { clearInterval(restInterval); restInterval = null; }
  state.restTimer.running = false; state.restTimer.secondsLeft = 0;
}
function startRestTimer(secs = 60) {
  stopRestTimer();
  state.restTimer.total = secs; state.restTimer.secondsLeft = secs; state.restTimer.running = true;
  if (state.activeTab === 'workout') render();
  restInterval = setInterval(() => {
    if (!state.restTimer.running) return;
    state.restTimer.secondsLeft--;
    const el = document.getElementById('rest-timer-secs');
    if (el) el.textContent = `${state.restTimer.secondsLeft}s`;
    if (state.restTimer.secondsLeft <= 0) {
      stopRestTimer(); playChime(); showToast('Rest done — ready for your next set!');
      if (state.activeTab === 'workout') render();
    }
  }, 1000);
}
function stopStretchTimer() {
  if (stretchInterval) { clearInterval(stretchInterval); stretchInterval = null; }
  state.stretchRunning = false;
}
function startStretchTimer() {
  stopStretchTimer();
  const cur = STRETCH_MOVES[state.stretchIdx] || STRETCH_MOVES[0];
  if (!state.stretchSecLeft || state.stretchSecLeft <= 0) state.stretchSecLeft = cur.secs;
  state.stretchRunning = true;
  stretchInterval = setInterval(() => {
    if (!state.stretchRunning) return;
    state.stretchSecLeft--;
    const el = document.getElementById('stretch-timer-disp');
    const bar = document.getElementById('stretch-timer-bar');
    if (el) el.textContent = `${state.stretchSecLeft}s`;
    if (bar) bar.style.width = `${Math.max(0, Math.round((state.stretchSecLeft / cur.secs) * 100))}%`;
    if (state.stretchSecLeft <= 0) {
      playChime();
      if (state.stretchIdx + 1 < STRETCH_MOVES.length) {
        state.stretchIdx++; state.stretchSecLeft = STRETCH_MOVES[state.stretchIdx].secs;
        showToast(`Next stretch: ${STRETCH_MOVES[state.stretchIdx].name}`);
        render();
      } else {
        stopStretchTimer(); state.bodyCheck.moved = true; addXP(15, 'Stretch routine complete!'); render();
      }
    }
  }, 1000);
}

function ensureCheckoffs(ex) {
  const target = getEffectiveSets(ex);
  if (!state.workoutCheckoffs[ex.id] || state.workoutCheckoffs[ex.id].length !== target) {
    state.workoutCheckoffs[ex.id] = Array(target).fill(false);
  }
  return state.workoutCheckoffs[ex.id];
}

/* Web Audio Soundscapes */
function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function stopNoise() {
  if (noiseNode) { try { noiseNode.stop(); noiseNode.disconnect(); } catch (e) {} noiseNode = null; }
  if (noiseGain) { try { noiseGain.disconnect(); } catch (e) {} noiseGain = null; }
}
function toggleNoise(type, forceOn = false) {
  if ((!forceOn && state.timer.noise === type) || type === 'off') {
    state.timer.noise = 'off'; stopNoise(); saveState();
    if (state.activeTab === 'focus' && state.focusSub === 'focus') render();
    return;
  }
  ensureAudio();
  if (!audioCtx) { showToast('Audio unavailable in this browser.'); return; }
  stopNoise();
  const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
  const out = buf.getChannelData(0);
  if (type === 'brown') {
    let last = 0;
    for (let i = 0; i < out.length; i++) { const w = Math.random() * 2 - 1; out[i] = (last + 0.02 * w) / 1.02; last = out[i]; out[i] *= 2.8; }
  } else if (type === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < out.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856; b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
  } else {
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < out.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; out[i] = (b0 + b1 + b2 + w * 0.05) * 0.9; }
  }
  noiseNode = audioCtx.createBufferSource(); noiseNode.buffer = buf; noiseNode.loop = true;
  const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = type === 'brown' ? 420 : type === 'pink' ? 950 : 1500;
  const baseVol = typeof state.timer.volume === 'number' ? state.timer.volume : 0.16;
  noiseGain = audioCtx.createGain(); noiseGain.gain.value = type === 'rain' ? baseVol * 0.7 : baseVol;
  noiseNode.connect(filter); filter.connect(noiseGain); noiseGain.connect(audioCtx.destination);
  noiseNode.start();
  state.timer.noise = type; saveState();
  showToast(type === 'brown' ? 'Brown noise on.' : type === 'pink' ? 'Pink noise on.' : 'Soft rain on.');
  if (state.activeTab === 'focus' && state.focusSub === 'focus') render();
}
function playChime() {
  ensureAudio(); if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(528, audioCtx.currentTime);
    g.gain.setValueAtTime(0.08, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.1);
    osc.connect(g); g.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 1.1);
  } catch (e) {}
}

/* Timer Engine */
function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
let timerEndAt = 0;
let timerMidpointNotified = false;
function startTimerTick() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  const modeTotal = Math.max(60, (state.timer.mode === 'work' ? (Number(state.timer.workMins) || 15) : (Number(state.timer.breakMins) || 3)) * 60);
  if (!Number.isFinite(Number(state.timer.secondsLeft)) || Number(state.timer.secondsLeft) <= 0) {
    state.timer.secondsLeft = modeTotal;
  }
  state.timer.running = true;
  timerEndAt = Date.now() + state.timer.secondsLeft * 1000;
  timerMidpointNotified = false;
  updateGlobalCounters();
  timerInterval = setInterval(() => {
    if (!state.timer.running) return;
    const rem = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
    if (rem > 0) {
      state.timer.secondsLeft = rem;
      const el = document.getElementById('timer-display');
      const mini = document.getElementById('home-mini-timer');
      if (mini) mini.textContent = formatTime(state.timer.secondsLeft);
      const ring = document.getElementById('timer-progress-ring');
      if (el) el.textContent = formatTime(state.timer.secondsLeft);
      if (ring) {
        const total = Math.max(1, (state.timer.mode === 'work' ? state.timer.workMins : state.timer.breakMins) * 60);
        const circ = 2 * Math.PI * 88;
        ring.style.strokeDashoffset = circ * (1 - (state.timer.secondsLeft / total));
      }
      const totalSec = (state.timer.mode === 'work' ? state.timer.workMins : state.timer.breakMins) * 60;
      if (!timerMidpointNotified && state.timer.mode === 'work' && totalSec >= 600 && state.timer.secondsLeft <= Math.floor(totalSec / 2)) {
        timerMidpointNotified = true;
        showToast('Midpoint check-in: relax your shoulders & sip water!');
      }
    } else {
      state.timer.secondsLeft = 0;
      clearInterval(timerInterval); timerInterval = null; state.timer.running = false; playChime();
      if (state.timer.mode === 'work') {
        const boundId = state.timer.boundTaskId;
        const boundAssignId = state.timer.boundAssignId;
        state.focusHistory.unshift({ id: 'fh-' + Date.now(), label: state.timer.label || 'Focus Sprint', minutes: state.timer.workMins, date: new Date().toISOString() });
        addXP(25, `Finished ${state.timer.workMins}m sprint!`);
        state.timer.mode = 'break'; state.timer.secondsLeft = state.timer.breakMins * 60;
        if (boundAssignId) {
          const ba = (state.assignments || []).find(a => a.id === boundAssignId);
          if (ba && ba.status !== 'Submitted') {
            ba.progress = Math.min(100, (Number(ba.progress) || 0) + 10);
            if (ba.progress >= 100) ba.status = 'Submitted';
            else if (ba.status === 'Not Started' || !ba.status) ba.status = 'In Progress';
            showToast(`"${ba.title}" auto-updated to ${ba.progress}%!`);
          }
          state.timer.boundAssignId = '';
        }
        if (boundId) {
          const bt = state.tasks.find(t => t.id === boundId && !t.done);
          if (bt) {
            showConfirm('Sprint complete!', `Mark "${bt.title}" as done?`, () => {
              bt.done = true; addXP(15, `Completed "${bt.title}"`); state.timer.boundTaskId = ''; saveState(); render();
            });
          }
        }
        if (state.timer.autoBreak) startTimerTick();
      } else {
        showToast('Break complete — ready whenever you are.'); state.timer.mode = 'work'; state.timer.secondsLeft = state.timer.workMins * 60;
      }
      saveState(); render();
    }
  }, 1000);
}
function pauseTimer() {
  state.timer.running = false;
  timerEndAt = 0;
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  updateGlobalCounters();
  if (state.activeTab === 'focus' && state.focusSub === 'focus') render();
}
function startFocusPreset(workMins, breakMins, label) {
  pauseTimer();
  state.timer.workMins = workMins; state.timer.breakMins = breakMins;
  state.timer.mode = 'work'; state.timer.secondsLeft = workMins * 60;
  state.timer.label = label || `${workMins}/${breakMins} Focus`;
  saveState();
  if (state.activeTab === 'focus' && state.focusSub === 'focus') render();
}

/* Modals & Toasts */
function escapeHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function showToast(msg, onUndo) {
  const box = document.getElementById('toast-container');
  const div = document.createElement('div');
  div.className = 'toast-enter pointer-events-auto card px-3.5 py-2.5 text-sm font-medium flex items-center gap-2 shadow-lg border-l-4 border-l-calm-500';
  div.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4 text-sage-500 shrink-0"></i><span class="flex-1">${escapeHtml(msg)}</span>${onUndo ? `<button type="button" class="toast-undo text-xs font-bold text-accent underline ml-1">Undo</button>` : ''}`;
  box.appendChild(div);
  if (onUndo) {
    div.querySelector('.toast-undo')?.addEventListener('click', () => { onUndo(); div.remove(); });
  }
  if (window.lucide?.createIcons) window.lucide.createIcons({ nodes: [div] });
  setTimeout(() => { if (div.isConnected) { div.style.opacity = '0'; div.style.transition = 'opacity 0.25s'; setTimeout(() => div.remove(), 260); } }, onUndo ? 4200 : 2800);
}
function showConfirm(title, msg, onConfirm) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-msg').textContent = msg;
  confirmCallback = onConfirm;
  const m = document.getElementById('confirm-modal'); m.classList.remove('hidden'); m.classList.add('flex');
}
function closeConfirm() { const m = document.getElementById('confirm-modal'); m.classList.add('hidden'); m.classList.remove('flex'); confirmCallback = null; }
function openDetailModal(title, html) {
  if (typeof document !== 'undefined' && document.activeElement) lastModalTrigger = document.activeElement;
  document.getElementById('detail-title').textContent = title;
  document.getElementById('detail-body').innerHTML = html;
  const m = document.getElementById('detail-modal'); m.classList.remove('hidden'); m.classList.add('flex');
  if (window.lucide?.createIcons) window.lucide.createIcons({ nodes: [m] });
}
let lastModalTrigger = null;
function closeDetailModal() {
  if (typeof stopFoodScannerCamera === 'function') stopFoodScannerCamera();
  const m = document.getElementById('detail-modal');
  if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
  if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
    try { lastModalTrigger.focus(); } catch (e) {}
    lastModalTrigger = null;
  }
}
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const cm = document.getElementById('confirm-modal');
      if (cm && !cm.classList.contains('hidden')) { closeConfirm(); return; }
      const sm = document.getElementById('stuck-modal');
      if (sm && !sm.classList.contains('hidden')) { closeStuckModal(); return; }
      const m = document.getElementById('detail-modal');
      if (m && !m.classList.contains('hidden')) closeDetailModal();
    }
  });
}
function openStuckModal() {
  const body = document.getElementById('stuck-modal-body');
  body.innerHTML = `<div class="space-y-2.5">${STUCK_OPTIONS.map(opt => `
    <div class="p-3.5 rounded-xl border border-theme hover:border-calm-500/40 transition cursor-pointer stuck-choice" data-stuck="${opt.id}">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-lg ${opt.color} flex items-center justify-center shrink-0"><i data-lucide="${opt.icon}" class="w-4 h-4"></i></div>
        <div class="font-semibold text-sm">${opt.label}</div>
        <i data-lucide="chevron-right" class="w-4 h-4 ml-auto text-muted"></i>
      </div>
      <div class="hidden mt-3 pt-3 border-t border-theme stuck-detail">
        <p class="text-sm text-muted leading-relaxed mb-3">${opt.action}</p>
        <button class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent text-white stuck-cta" data-stuck-cta="${opt.id}">${opt.cta}</button>
      </div>
    </div>`).join('')}</div>`;
  const m = document.getElementById('stuck-modal'); m.classList.remove('hidden'); m.classList.add('flex');
  if (window.lucide?.createIcons) window.lucide.createIcons({ nodes: [m] });
  body.querySelectorAll('.stuck-choice').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.stuck-cta')) return;
      body.querySelectorAll('.stuck-detail').forEach(d => d.classList.add('hidden'));
      el.querySelector('.stuck-detail').classList.remove('hidden');
    });
  });
  body.querySelectorAll('.stuck-cta').forEach(btn => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); const opt = STUCK_OPTIONS.find(o => o.id === btn.dataset.stuckCta); if (opt) opt.ctaAction(); });
  });
}
function closeStuckModal() { const m = document.getElementById('stuck-modal'); m.classList.add('hidden'); m.classList.remove('flex'); }

function destroyCharts() {
  Object.values(charts).forEach(c => { try { c.destroy(); } catch (e) {} });
  charts = {};
}

function updateGlobalCounters() {
  const openTasks = state.tasks.filter(t => !t.done).length;
  const badge = document.getElementById('nav-task-badge'); if (badge) badge.textContent = String(openTasks);
  const sxp = document.getElementById('sidebar-xp'); if (sxp) sxp.textContent = `${state.momentumXP} XP`;
  const mxp = document.getElementById('mobile-xp'); if (mxp) mxp.textContent = `${state.momentumXP} XP`;
  const dot = document.getElementById('nav-timer-dot'); if (dot) dot.classList.toggle('hidden', !state.timer.running);
}

function navigate(tab) { if (tab !== 'focus') { state.zenMode = false; stopBreathing(); }
  if (tab !== 'workout') { stopStretchTimer(); } state.activeTab = tab; saveState(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

const SUPPORT_MODES = {
  survival: { label: 'Survival', short: 'Bare min', color: 'bg-sage-500/15 text-sage-600 dark:text-emerald-300', desc: 'Only water, food, meds & 1 tiny win. Extra clutter hidden.' },
  gentle: { label: 'Gentle', short: 'Low demand', color: 'bg-calm-500/15 text-calm-600 dark:text-sky-300', desc: 'Lower pace, fewer tasks, soft transitions.' },
  standard: { label: 'Standard', short: 'Balanced', color: 'bg-accent-soft text-accent', desc: 'Full assistant flow across all tabs.' },
  hyperfocus: { label: 'Hyperfocus Guard', short: 'Guard on', color: 'bg-warm-500/15 text-warm-600 dark:text-amber-300', desc: 'Adds reminders to hydrate, eat & pause.' }
};

function getAssistantNudge() {
  const hour = new Date().getHours();
  const open = state.tasks.filter(t => !t.done);
  const urgent = open.find(t => t.priority === 'urgent');
  const meals = getMealsTotals();
  const dueTomorrow = state.assignments.find(a => a.progress < 100 && a.dueDays <= 1);
  if (state.mood === 'overloaded') {
    return { icon: 'wind', title: 'Overload check', text: 'Your mood is set to Overloaded. Pause extra input, dim a screen, or do 60s of box breathing.', cta: 'Sensory Reset', action: 'go_reset' };
  }
  if (state.mood === 'scattered') {
    return { icon: 'shuffle', title: 'Scattered brain? Let me pick.', text: 'Skip choosing from the full list — let me hand you one tiny doable step.', cta: 'Pick For Me', action: 'pick_one' };
  }
  if (state.supportMode === 'survival') {
    return { icon: 'shield', title: 'Survival Mode active', text: 'Your only job right now is body basics (water, food, meds) and resting without guilt.', cta: 'Open Body Check', action: 'body_focus' };
  }
  if (!state.bodyCheck.water && state.hydration < 2 && hour >= 10) {
    return { icon: 'droplets', title: 'Quick hydration cue', text: 'A few sips of water right now helps steady focus and energy.', cta: '+1 Cup', action: 'add_water' };
  }
  if (hour >= 12 && meals.protein < 15 && !state.bodyCheck.fed) {
    return { icon: 'utensils', title: 'Fuel check', text: "You're light on fuel so far today. Grabbing a quick 5-min snack can lift brain fog.", cta: 'Quick Snack Ideas', action: 'go_meals' };
  }
  if (state.supportMode === 'hyperfocus') {
    return { icon: 'eye', title: 'Hyperfocus guard', text: 'Quick scan: unclench your jaw, drop your shoulders, sip water, and decide when to stop.', cta: 'Breathe 60s', action: 'go_reset' };
  }
  if (dueTomorrow) {
    return { icon: 'graduation-cap', title: 'Coming up soon', text: `"${dueTomorrow.title}" is due soon (${dueTomorrow.progress}% done). Even 15 focused minutes helps.`, cta: 'Start 15m Sprint', action: 'sprint_school' };
  }
  if (urgent) {
    return { icon: 'sparkles', title: 'One calm next step', text: `Start with "${urgent.title}" — just 2 minutes of setup counts.`, cta: 'Focus Now', action: 'focus_urgent' };
  }
  return { icon: 'sun', title: 'You have breathing room', text: 'Nothing urgent is pressing. Check your routines or take a guilt-free recharge.', cta: 'Pick For Me', action: 'pick_one' };
}

function openPickForMe() {
  const open = state.tasks.filter(t => !t.done);
  if (!open.length) { showToast('All tasks are done — enjoy the break!'); return; }
  const pool = state.supportMode === 'survival' ? open.filter(t => t.energy === 1 || t.priority === 'urgent') : open;
  const list = pool.length ? pool : open;
  const pick = list[Math.floor(Math.random() * list.length)];
  openDetailModal('Decision Helper — Just One Thing', `
    <div class="p-4 rounded-2xl surface-muted mb-4">
      <div class="text-[11px] font-semibold uppercase text-muted mb-1">Ignore the rest for now</div>
      <div class="text-base font-bold">${escapeHtml(pick.title)}</div>
      <div class="text-xs text-muted mt-1">~${pick.minutes} min · Energy ${pick.energy}/3</div>
    </div>
    <p class="text-xs text-muted mb-4">Permission to do just 2 minutes of setup, or swap if your brain says "nope" right now.</p>
    <div class="flex gap-2">
      <button id="pfm-swap" class="flex-1 py-2.5 rounded-xl text-xs font-semibold surface-muted">Swap</button>
      <button id="pfm-start" class="flex-[2] py-2.5 rounded-xl text-xs font-semibold bg-accent text-white">Start ${Math.min(25, Math.max(5, pick.minutes || 15))}m Timer</button>
    </div>
  `);
  document.getElementById('pfm-swap')?.addEventListener('click', () => openPickForMe());
  document.getElementById('pfm-start')?.addEventListener('click', () => {
    closeDetailModal();
    startFocusPreset(Math.min(25, Math.max(5, pick.minutes || 15)), 5, pick.title);
    state.focusSub = 'focus';
    navigate('focus');
  });
}

function calcLeaveTimes() {
  const lp = state.leavePlanner;
  const parts = (lp.arriveAt || '14:00').split(':').map(Number);
  const arriveMins = (parts[0] || 0) * 60 + (parts[1] || 0);
  const leaveMins = arriveMins - (Number(lp.commuteMins) || 0) - (Number(lp.bufferMins) || 0);
  const prepMins = leaveMins - (Number(lp.prepMins) || 0);
  const fmt = (total) => {
    const m = ((total % 1440) + 1440) % 1440;
    const hh = Math.floor(m / 60), mm = m % 60;
    const ap = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${String(mm).padStart(2, '0')} ${ap}`;
  };
  return { leave: fmt(leaveMins), prep: fmt(prepMins) };
}

function getTimeAnchorInfo() {
  const now = new Date();
  const minsNow = now.getHours() * 60 + now.getMinutes();
  const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const blocks = [
    { name: 'Morning', end: 11 * 60 },
    { name: 'Midday', end: 15 * 60 },
    { name: 'Afternoon', end: 19 * 60 },
    { name: 'Evening', end: 23 * 60 }
  ];
  const cur = blocks.find(b => minsNow < b.end) || { name: 'Late Night', end: 24 * 60 };
  const left = Math.max(0, cur.end - minsNow);
  const hrs = Math.floor(left / 60), rm = left % 60;
  const leftStr = hrs > 0 ? `${hrs}h ${rm}m left` : `${rm}m left`;
  return { timeStr, block: cur.name, leftStr };
}

function getHardStopCountdown() {
  const now = new Date();
  const minsNow = now.getHours() * 60 + now.getMinutes();
  const [hh, mm] = (state.hardStop.time || '16:00').split(':').map(Number);
  const target = (hh || 0) * 60 + (mm || 0);
  const diff = target - minsNow;
  if (diff <= -15) return 'Passed for today';
  if (diff <= 0) return 'Happening now';
  const h = Math.floor(diff / 60), m = diff % 60;
  return h > 0 ? `in ${h}h ${m}m` : `in ${m}m`;
}

const MOODS = [
  ['calm', 'Calm'],
  ['scattered', 'Scattered'],
  ['wired', 'Wired'],
  ['overloaded', 'Overloaded'],
  ['flat', 'Flat']
];

function getEnergyMeta(lvl) {
  const m = {
    1: { label: 'Running Low', color: 'text-sage-600 bg-sage-500/15', tip: 'Protect your battery — one 5-minute win counts as a full day.' },
    2: { label: 'Gentle Pace', color: 'text-calm-600 bg-calm-500/15', tip: 'Stick to low-friction tasks or a short 15-minute sprint.' },
    3: { label: 'Steady', color: 'text-calm-600 bg-calm-500/15', tip: 'Good rhythm for one medium task plus a stretch break.' },
    4: { label: 'Focused', color: 'text-warm-600 bg-warm-500/15', tip: 'Ride this wave on the task or assignment that matters most.' },
    5: { label: 'Full Spark', color: 'text-plum-600 bg-plum-500/15', tip: 'Strong momentum! Set a break timer so you don’t burn out.' }
  };
  return m[lvl] || m[3];
}

const LOW_DOPAMINE_MEALS = [
  { id: 'ld1', name: 'PB + banana toast', cal: 340, protein: 11, carbs: 44, fat: 14, fiber: 5, cat: 'Breakfast' },
  { id: 'ld2', name: 'Greek yogurt + pecans & honey', cal: 330, protein: 17, carbs: 26, fat: 18, fiber: 3, cat: 'Snacks' },
  { id: 'ld3', name: 'Cheese, crackers & almonds', cal: 360, protein: 14, carbs: 24, fat: 24, fiber: 3, cat: 'Snacks' },
  { id: 'ld4', name: 'Breakfast sausage + toast', cal: 390, protein: 18, carbs: 26, fat: 24, fiber: 2, cat: 'Breakfast' },
  { id: 'ld5', name: 'Ready protein shake + apple', cal: 260, protein: 25, carbs: 32, fat: 3, fiber: 4, cat: 'Snacks' }
];

const CALORIE_BOOSTERS = [
  { id: 'cb1', name: 'Olive oil (1 tbsp)', cal: 120, protein: 0, carbs: 0, fat: 14, fiber: 0 },
  { id: 'cb2', name: 'Peanut butter (1 tbsp)', cal: 95, protein: 4, carbs: 3, fat: 8, fiber: 1 },
  { id: 'cb3', name: 'Pecans (1 oz)', cal: 196, protein: 3, carbs: 4, fat: 20, fiber: 3 },
  { id: 'cb4', name: 'Almonds (1 oz)', cal: 164, protein: 6, carbs: 6, fat: 14, fiber: 4 },
  { id: 'cb5', name: 'Whole milk (1 cup)', cal: 150, protein: 8, carbs: 12, fat: 8, fiber: 0 },
  { id: 'cb6', name: 'Half avocado', cal: 120, protein: 1, carbs: 6, fat: 11, fiber: 5 },
  { id: 'cb7', name: 'Honey drizzle (1 tbsp)', cal: 64, protein: 0, carbs: 17, fat: 0, fiber: 0 }
];

function guessAisle(name) {
  const n = String(name || '').toLowerCase();
  if (/apple|banana|berr|spinach|broccoli|avocado|onion|tomato|lettuce|fruit|veg|pineapple|potato/.test(n)) return 'Produce';
  if (/chicken|sausage|beef|turkey|egg|salmon|tuna|shrimp|tofu|pork|protein/.test(n)) return 'Protein';
  if (/yogurt|milk|cheese|cheddar|butter|cream|cottage/.test(n)) return 'Dairy';
  if (/almond|pecan|peanut|nut|cracker|chip|shake|bar|honey|granola/.test(n)) return 'Snacks';
  if (/rice|toast|bread|oat|pasta|oil|sauce|soy|cinnamon|bean|sourdough/.test(n)) return 'Pantry';
  return 'Other';
}

function normalizeMealCat(cat) {
  const c = String(cat || '').toLowerCase();
  if (c.includes('break')) return 'Breakfast';
  if (c.includes('lunch')) return 'Lunch';
  if (c.includes('dinner')) return 'Dinner';
  return 'Snacks';
}

// Peer-reviewed clinical, medical, kinesiology & mental health evidence registry
const EVIDENCE_LIBRARY = [
  {
    domain: 'Kinesiology & Resistance Training',
    icon: 'dumbbell',
    sources: 'ACSM Position Stand · NSCA · Schoenfeld et al. (2016, 2017) · Grgic et al. (2018) · Zourdos et al. (2016)',
    details: '4–7 exercises/session (10–20 hard sets/muscle/wk) avoids junk volume; 120s rest for hypertrophy and 180s for heavy strength (4–6 reps) outperforms short rests; 1–3 RIR (Reps in Reserve) autoregulates intensity; RAMP warm-ups prepare target joints.'
  },
  {
    domain: 'Sports Nutrition & Hydration',
    icon: 'utensils',
    sources: 'ISSN Position Stand (2017, 2023) · Morton et al. (2018) · Helms et al. (2014) · PROT-AGE · NASEM / USDA DRI',
    details: 'Protein scaled to 1.6–2.2 g/kg (0.73–1.0 g/lb) with +0.1 g/lb for age 55+ anabolic resistance; fat kept >=20–30% kcal for endocrine health; fiber at 14 g/1,000 kcal (NASEM DRI); hydration scaled to ~0.5 oz/lb (~30–35 mL/kg) + training fluids rather than the unscientific 8×8 myth.'
  },
  {
    domain: 'ADHD & Executive Function',
    icon: 'timer',
    sources: 'DSM-5-TR / ICD-11 · BRIEF-A (Roth et al., 2005) · Barkley (2015) · Ramsay (2020, Adult ADHD CBT) · Söderlund et al. (2007, 2016) · Risko & Gilbert (2016)',
    details: 'Visible ring timers externalize time to counter time-blindness; 5-min "Just Start" sprints use Behavioral Activation to lower initiation friction; Brown/Pink noise leverages the Moderate Brain Arousal (stochastic resonance) model; the Parking Lot applies Cognitive Offloading to protect working memory.'
  },
  {
    domain: 'Mental Health & Nervous System',
    icon: 'wind',
    sources: 'Balban et al. (2023, Cell Reports Medicine) · Zaccaro et al. (2018) · Lieberman et al. (2007) · Beck CBT · Linehan DBT',
    details: 'Cyclic Sighing (double inhale + extended exhale) is RCT-proven to rapidly down-regulate autonomic arousal; paced/extended-exhale breathing boosts vagal tone; RSD Reset pairs Affect Labeling (reduces amygdala reactivity) with CBT cognitive reappraisal & DBT "Check the Facts".'
  },
  {
    domain: 'Learning & Memory Science',
    icon: 'graduation-cap',
    sources: 'Cepeda et al. (2006, Psych. Bull.) · Dunlosky et al. (2013, PSPI) · Roediger & Karpicke (2006)',
    details: '7-Day Workload Spreader enforces Distributed Practice (Spacing Effect) over cramming; auto-generated study steps prioritize Active Recall / Retrieval Practice (self-testing) and self-explanation over passive rereading.'
  },
  {
    domain: 'Cycle & Symptom Autoregulation',
    icon: 'activity',
    sources: 'McNulty et al. (2020, Sports Med.) · Colenso-Semple et al. (2023) · Eng et al. (2024)',
    details: 'Meta-analyses show cycle phase alone does not dictate a rigid training split—daily symptom and RIR autoregulation works best. Late-luteal / perimenstrual estrogen drops can temporarily increase ADHD friction for some people, making personal symptom logs useful for support adjustments.'
  }
];

function openEvidenceModal(focusDomain = '') {
  const html = `
    <div class="space-y-3 text-left">
      <p class="text-xs text-muted leading-relaxed">Every formula, timer, macro target, and training rule in Aviva is grounded in peer-reviewed medical, kinesiology, sports nutrition, and clinical psychology research—never arbitrary heuristics.</p>
      <div class="space-y-2.5 max-h-[58vh] overflow-y-auto pr-1">
        ${EVIDENCE_LIBRARY.map(item => `
          <div class="p-3.5 rounded-xl border ${focusDomain && item.domain.toLowerCase().includes(focusDomain.toLowerCase()) ? 'border-accent bg-accent-soft/40' : 'border-theme surface-muted'} space-y-1">
            <div class="flex items-center gap-1.5 text-xs font-bold"><i data-lucide="${item.icon}" class="w-3.5 h-3.5 text-accent"></i><span>${escapeHtml(item.domain)}</span></div>
            <div class="text-[11px] font-semibold text-accent">${escapeHtml(item.sources)}</div>
            <p class="text-[11px] text-muted leading-relaxed">${escapeHtml(item.details)}</p>
          </div>
        `).join('')}
      </div>
      <div class="p-2.5 rounded-xl border border-theme text-[11px] text-muted">
        <strong>Clinical Note:</strong> Aviva is an evidence-based self-management tool and does not replace individualized medical, nutritional, or psychiatric care.
      </div>
    </div>`;
  openDetailModal('Evidence & Clinical Basis', html);
}

// Evidence-based relevant macros per Body Goal (ISSN 2017/2023 · ACSM · NASEM — low cognitive load)
const GOAL_MACRO_PROFILES = {
  gain_weight: {
    primary: ['cal', 'protein'],
    secondary: ['carbs'],
    why: 'ISSN / ACSM: Modest surplus (+300–500 kcal), 1.6–2.0 g/kg protein for synthesis, and carbs to fuel hypertrophy volume.'
  },
  build_muscle: {
    primary: ['cal', 'protein'],
    secondary: ['carbs'],
    why: 'ISSN / Morton et al. (2018): 1.6–2.2 g/kg protein plus energy & carbs to support progressive hypertrophy sets.'
  },
  strength: {
    primary: ['protein', 'carbs'],
    secondary: ['cal'],
    why: 'NSCA / ISSN: Protein for neuromuscular recovery and carbs + energy to maintain heavy-lift CNS output.'
  },
  lose_fat: {
    primary: ['cal', 'protein'],
    secondary: ['fiber'],
    why: 'Helms et al. (2014) / NASEM: Modest deficit, high protein to preserve lean mass, and 14 g/1,000 kcal fiber for satiety.'
  },
  endurance: {
    primary: ['carbs', 'cal'],
    secondary: ['protein'],
    why: 'ACSM / ISSN: Carbohydrates & energy replenish muscle glycogen, paired with protein for tissue repair.'
  },
  mobility: {
    primary: ['protein', 'fiber'],
    secondary: [],
    why: 'NASEM / PROT-AGE: Steady protein and dietary fiber for connective-tissue health without calorie-tracking pressure.'
  }
};

function getRelevantMacrosForGoal(goalKey) {
  const k = goalKey || state.fitnessPrefs?.goalKey || 'gain_weight';
  const prof = GOAL_MACRO_PROFILES[k] || GOAL_MACRO_PROFILES.gain_weight;
  if (state.showAllMacros) {
    return { primary: ['cal', 'protein'], secondary: ['carbs', 'fat', 'fiber'], all: ['cal', 'protein', 'carbs', 'fat', 'fiber'], why: 'Showing all 5 macros (manual toggle).' };
  }
  return { ...prof, all: [...prof.primary, ...prof.secondary] };
}

function syncNutritionFromBodyGoals() {
  if (state.nutritionAutoSync === false) return;
  const g = getPersonalizedTargets(state.fitnessPrefs);
  state.calorieGoal = g.calTarget;
  state.proteinGoal = g.proTarget;
}

// Evidence-based hydration target (NASEM / ACSM: ~0.5 oz/lb baseline + training fluid, in 8-oz cups)
function getHydrationTargetCups() {
  const wt = getCurrentBodyWeightLb();
  const baseCups = wt ? Math.round((wt * 0.5) / 8) : 9; // ~2.2L adult baseline when weight not entered
  const trainedToday = (state.workoutHistory || []).some(w => (w.date || '').slice(0, 10) === new Date().toISOString().slice(0, 10));
  return Math.max(7, Math.min(16, baseCups + (trainedToday ? 2 : 0)));
}

function getMacroTargets() {
  const auto = state.nutritionAutoSync !== false;
  const g = getPersonalizedTargets(state.fitnessPrefs);
  const k = state.fitnessPrefs?.goalKey || 'gain_weight';
  const cal = Math.max(1200, auto ? g.calTarget : (Number(state.calorieGoal) || g.calTarget || 2000));
  const protein = Math.max(60, auto ? g.proTarget : (Number(state.proteinGoal) || g.proTarget || 120));
  // ISSN / ACSM: Keep dietary fat >=20% kcal (min ~0.5 g/kg for endocrine health)
  const fatPct = (k === 'lose_fat' || k === 'endurance') ? 0.25 : k === 'mobility' ? 0.30 : 0.28;
  const minFatG = g.currentWeightLb ? Math.round((g.currentWeightLb / 2.20462) * 0.5) : 40;
  const fat = Math.max(minFatG, Math.round((cal * fatPct) / 9));
  const carbs = Math.max(50, Math.round((cal - protein * 4 - fat * 9) / 4));
  const fiber = Math.max(20, Math.round((cal / 1000) * 14)); // NASEM / USDA DRI: 14 g per 1,000 kcal
  const tw = Number(state.fitnessPrefs?.targetWeightLb);
  const targetWeightLb = (Number.isFinite(tw) && tw >= 60 && tw <= 500) ? Number(tw.toFixed(1)) : null;
  return { cal, protein, carbs, fat, fiber, auto, goalLabel: g.label, weightLb: g.currentWeightLb, targetWeightLb };
}

function getMealsTotals() {
  return state.meals.reduce((a, m) => ({
    cal: a.cal + (Number(m.cal) || 0),
    protein: a.protein + (Number(m.protein) || 0),
    carbs: a.carbs + (Number(m.carbs) || 0),
    fat: a.fat + (Number(m.fat) || 0),
    fiber: a.fiber + (Number(m.fiber) || 0)
  }), { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
}

function syncMealConsistency(totals) {
  const target = getMacroTargets();
  const calPct = Math.round((totals.cal / target.cal) * 100);
  const proPct = Math.round((totals.protein / target.protein) * 100);
  const hit = calPct >= 80 && proPct >= 80;
  if (!Array.isArray(state.mealConsistency) || !state.mealConsistency.length) return;
  const last = state.mealConsistency[state.mealConsistency.length - 1];
  if (last) { last.hit = hit; last.pct = Math.min(100, calPct); }
}

function defaultDueDateIso(offsetDays = 3) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + (Number(offsetDays) || 0));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getAssignDueDays(a) {
  if (!a) return 0;
  if (a.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(String(a.dueDate))) {
    const [y, m, d] = String(a.dueDate).split('-').map(Number);
    const due = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((due.getTime() - today.getTime()) / 86400000);
  }
  return Number(a.dueDays) || 0;
}

function formatDueDateShort(a) {
  if (!a?.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(a.dueDate))) return '';
  const [y, m, d] = String(a.dueDate).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function computeStudySpread(courseFilter = 'all') {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    return { label: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-US', { weekday: 'short' }), mins: 0 };
  });
  (state.assignments || []).forEach(a => {
    if (a.status === 'Submitted') return;
    if (courseFilter && courseFilter !== 'all' && a.courseId !== courseFilter) return;
    const rem = Math.max(0, (Number(a.estHours) || 0) * 60 * (1 - (Number(a.progress) || 0) / 100));
    const span = Math.max(1, Math.min(7, getAssignDueDays(a) || 1));
    for (let i = 0; i < span; i++) days[i].mins += rem / span;
  });
  days.forEach(d => d.mins = Math.round(d.mins));
  return days;
}

/* Sub-tab bar helper */
function subTabs(items, active, dataAttr) {
  return `<div class="flex gap-1 p-1 rounded-xl surface-muted border border-theme overflow-x-auto no-scrollbar self-start max-w-full">
    ${items.map(([id, label]) => `
      <button ${dataAttr}="${id}" class="whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold transition ${active === id ? 'bg-white dark:bg-slate-800 shadow-sm text-accent' : 'text-muted hover:text-slate-800 dark:hover:text-slate-200'}">${label}</button>
    `).join('')}
  </div>`;
}

/* Context-aware Coach reply */
/* ---------------- EVIDENCE-BASED GOAL PLAYBOOK ENGINE ---------------- */
function buildCustomGoalStrategy(goal) {
  const title = String(goal?.title || '').trim();
  const target = String(goal?.target || '').trim();
  const low = (title + ' ' + target).toLowerCase();

  // Domain-matched peer-reviewed strategies + WOOP / Implementation Intentions (Gollwitzer 1999; Oettingen 2014)
  if (/run|5k|10k|marathon|cardio|walk|steps|jog|swim|bike|cycl/.test(low)) {
    return {
      domain: 'Cardio & Endurance',
      bestWay: 'Follow the 80/20 polarized rule (Seiler, 2010): keep ~80% of sessions at conversational Zone 2 pace and cap weekly volume increases at ≤10% to prevent overuse injury.',
      nextMove: `Schedule 3 short sessions/wk and start with a 10-min easy pace block for "${title}".`,
      taskText: `10-min easy starter session: ${title}`,
      cite: 'Seiler (2010); ACSM'
    };
  }
  if (/save|money|budget|debt|pay off|invest|financ|fund|\$/.test(low)) {
    return {
      domain: 'Financial Goal',
      bestWay: 'Automate transfers on payday before discretionary spending ("pay yourself first" — Thaler & Benartzi, 2004) and set a weekly 5-min balance check.',
      nextMove: `Divide ${target || 'your target'} by weeks remaining and set up one automatic recurring transfer.`,
      taskText: `Set up recurring auto-transfer for: ${title}`,
      cite: 'Thaler & Benartzi (2004)'
    };
  }
  if (/exam|test|study|grade|gpa|class|course|cert|degree|thesis|paper|read|book|learn|language/.test(low)) {
    return {
      domain: 'Learning & Mastery',
      bestWay: 'Use spaced retrieval practice (Cepeda et al., 2006; Roediger & Karpicke, 2006): short 15–25 min active-recall sessions spread across days beat cramming by ~2× on retention.',
      nextMove: `Do one 15-min closed-book recall or reading sprint on "${title}" right after an existing daily anchor.`,
      taskText: `15-min active-recall sprint: ${title}`,
      cite: 'Cepeda et al. (2006); Roediger & Karpicke (2006)'
    };
  }
  if (/sleep|bed|wake|insomnia|rest/.test(low)) {
    return {
      domain: 'Sleep & Circadian',
      bestWay: 'Anchor a consistent wake time ±30 min daily, get 10–15 min morning outdoor light, cut caffeine 8–10h before bed (Drake et al., 2013), and dim screens 30 min prior.',
      nextMove: `Set a 30-min wind-down alarm before your target bedtime for "${title}".`,
      taskText: `Set 30-min bedtime wind-down cue: ${title}`,
      cite: 'AASM; Drake et al. (2013)'
    };
  }
  if (/job|career|resume|interview|apply|network|promot|portfolio/.test(low)) {
    return {
      domain: 'Career & Job Search',
      bestWay: 'Focus on controllable weekly input targets (Locke & Latham, 2002): e.g. 2–3 tailored applications + 1 warm outreach/wk outperforms mass-applying and protects motivation.',
      nextMove: `Pick 1 role or contact and spend 15 min tailoring your resume or message for "${title}".`,
      taskText: `15-min focused career action: ${title}`,
      cite: 'Locke & Latham (2002)'
    };
  }
  if (/weight|muscle|lift|gym|strength|fat|protein|diet|eat|water|hydrat/.test(low)) {
    return {
      domain: 'Body & Nutrition',
      bestWay: 'Pair progressive resistance training (2–4×/wk, 1–3 RIR) with daily protein (1.6–2.0 g/kg; Morton et al., 2018) and modest calorie adjustments (±250–500 kcal/day).',
      nextMove: `Sync your target weight & body goal in Workouts → Setup so macros and sets auto-calibrate.`,
      taskText: `Log today's protein & training step for: ${title}`,
      cite: 'Morton et al. (2018); Schoenfeld et al. (2016)'
    };
  }
  if (/meditat|mindful|stress|anxiet|calm|journal|therapy|mental/.test(low)) {
    return {
      domain: 'Mental Health & Regulation',
      bestWay: '5 min/day of cyclic sighing (double inhale + long exhale) reduces daily anxiety and improves mood more than longer unstructured sessions (Balban et al., 2023).',
      nextMove: `Anchor 3–5 min of guided breathing or journaling right after waking or before bed.`,
      taskText: `5-min daily regulation check-in: ${title}`,
      cite: 'Balban et al. (2023)'
    };
  }
  // General goal: WOOP + Implementation Intentions + Habit Stacking
  return {
    domain: 'Personal Goal',
    bestWay: 'Use an If-Then Implementation Intention (Gollwitzer, 1999) + Habit Stacking (Lally et al., 2010): tie a tiny 2–5 min starter step to an existing daily cue and pre-plan 1 obstacle workaround.',
    nextMove: `Define "After [daily habit], I will spend 5 min on ${title}"${target ? ` (Target: ${target})` : ''}.`,
    taskText: `5-min starter step: ${title}`,
    cite: 'Gollwitzer (1999); Lally et al. (2010)'
  };
}

function getFuelGapStrategy() {
  const totals = getMealsTotals();
  const targets = getMacroTargets();
  const goalKey = state.fitnessPrefs?.goalKey || 'build_muscle';
  const calLeft = Math.max(0, targets.cal - totals.cal);
  const proLeft = Math.max(0, targets.protein - totals.protein);
  const waterGoal = getHydrationTargetCups();
  const waterLeft = Math.max(0, waterGoal - (Number(state.hydration) || 0));

  if (proLeft === 0 && calLeft <= 150) {
    return waterLeft > 0
      ? `Macros on track! Finish ${waterLeft} more cup${waterLeft === 1 ? '' : 's'} of water to hit today's ${waterGoal}-cup hydration goal.`
      : `Daily nutrition & hydration goals hit — great consistency.`;
  }
  const feedings = proLeft > 45 ? 2 : 1;
  const perMealPro = Math.min(45, Math.max(20, Math.round(proLeft / feedings)));
  if (goalKey === 'lose_fat') {
    return proLeft > 0
      ? `Best way to hit today's cut: prioritize ${proLeft}g protein (~${feedings}× ${perMealPro}g lean protein + high-fiber veg/fruit) within your ${calLeft} kcal left for satiety & muscle retention (Helms et al., 2014).`
      : `Protein hit! Keep remaining ${calLeft} kcal focused on high-fiber produce & hydration to stay full.`;
  }
  if (goalKey === 'gain_weight') {
    return `Best way to hit today's surplus: close ${calLeft} kcal & ${proLeft}g protein with ${feedings} ${perMealPro}g-protein meal${feedings > 1 ? 's' : ''} plus an easy liquid or calorie-dense add-on (shake, nut butter, olive oil).`;
  }
  return proLeft > 0
    ? `Best way to hit today's fuel goal: split your remaining ${proLeft}g protein into ${feedings} feeding${feedings > 1 ? 's' : ''} of ~${perMealPro}g (25–40g/meal optimizes MPS; ISSN) with ${calLeft} kcal remaining.`
    : `Protein hit! Fill remaining ${calLeft} kcal with quality carbs & healthy fats to fuel training and focus.`;
}

function getBodyGoalBestWay() {
  const fp = state.fitnessPrefs || {};
  const goalKey = fp.goalKey || 'build_muscle';
  const gSpec = BODY_GOALS[goalKey] || BODY_GOALS.build_muscle;
  const curW = Number(getCurrentBodyWeightLb()) || 0;
  const targetW = Number(fp.targetWeightLb) || 0;
  const hasWeightGoal = curW >= 60 && targetW >= 60 && Math.abs(targetW - curW) > 0.5;
  const days = Number(fp.daysPerWeek) || 3;
  const targets = getMacroTargets();

  let paceNote = '';
  if (hasWeightGoal) {
    const diff = targetW - curW;
    const absDiff = Math.abs(diff);
    const wkRate = diff > 0 ? Math.max(0.25, Math.min(0.75, +(curW * 0.0035).toFixed(2))) : Math.max(0.5, Math.min(1.5, +(curW * 0.0075).toFixed(2)));
    const estWks = Math.max(1, Math.round(absDiff / wkRate));
    paceNote = `Sustainable pace: ~${wkRate} lb/wk (~${estWks} wks to ${targetW} lb). `;
  }
  return `${paceNote}Train ${days}×/wk at ${gSpec.reps} reps (${gSpec.rir}, ${gSpec.restSecs}s rest) + hit ~${targets.cal} kcal & ${targets.protein}g protein/day.`;
}

function computeGoalPlaybook() {
  const items = [];
  const fp = state.fitnessPrefs || {};
  const goalKey = fp.goalKey || 'build_muscle';
  const gSpec = BODY_GOALS[goalKey] || BODY_GOALS.build_muscle;
  const curW = Number(getCurrentBodyWeightLb()) || 0;
  const targetW = Number(fp.targetWeightLb) || 0;
  const hasWeightGoal = curW >= 60 && targetW >= 60 && Math.abs(targetW - curW) > 0.5;

  // 1. Body & Training Goal
  items.push({
    id: 'sys_body',
    kind: 'system',
    badge: 'Body & Training',
    title: hasWeightGoal ? `${gSpec.label} (${curW} → ${targetW} lb)` : gSpec.label,
    bestWay: getBodyGoalBestWay(),
    cite: 'NSCA; Schoenfeld et al. (2016); Morton et al. (2018)',
    actionLabel: 'Open Workouts',
    actionNav: 'workout'
  });

  // 2. Nutrition & Hydration Goal
  const totals = getMealsTotals();
  const targets = getMacroTargets();
  const waterGoal = getHydrationTargetCups();
  items.push({
    id: 'sys_fuel',
    kind: 'system',
    badge: 'Fuel & Hydration',
    title: `${totals.protein}/${targets.protein}g protein · ${totals.cal}/${targets.cal} kcal · ${state.hydration}/${waterGoal} cups`,
    bestWay: getFuelGapStrategy(),
    cite: 'ISSN (2017); NASEM/ACSM',
    actionLabel: 'Log Fuel',
    actionNav: 'meals'
  });

  // 3. Sleep Goal
  const sleepHrs = Number(state.user?.sleepGoalHrs) || 7.5;
  items.push({
    id: 'sys_sleep',
    kind: 'system',
    badge: 'Sleep Goal',
    title: `${sleepHrs} hrs / night target`,
    bestWay: `Protect a fixed wake window, stop caffeine 8–10h before bed (Drake et al., 2013), and start a 30-min dim-light wind-down ${sleepHrs + 0.5}h before wake time.`,
    cite: 'AASM; Drake et al. (2013)',
    actionLabel: 'Breathe & Wind Down',
    actionNav: 'focus'
  });

  // 4. School / Study Goal (if active assignments exist)
  const activeAssign = (state.assignments || []).filter(a => a.status !== 'Submitted').sort((a, b) => getAssignDueDays(a) - getAssignDueDays(b));
  if (activeAssign.length) {
    const top = activeAssign[0];
    const spreadToday = computeStudySpread()[0]?.mins || 25;
    const dueD = getAssignDueDays(top);
    items.push({
      id: 'sys_school',
      kind: 'system',
      badge: 'School Goal',
      title: `${activeAssign.length} active · Next: ${top.title} (${dueD < 0 ? `${Math.abs(dueD)}d late` : dueD === 0 ? 'due today' : `${dueD}d left`})`,
      bestWay: `Hit today's ${spreadToday}-min spaced-study pace in 15–25 min active-recall sprints rather than cramming (Cepeda et al., 2006).`,
      cite: 'Cepeda et al. (2006); Roediger & Karpicke (2006)',
      actionLabel: 'Open School',
      actionNav: 'school'
    });
  }

  // 5. Custom User Goals
  (state.userGoals || []).forEach(g => {
    const strat = buildCustomGoalStrategy(g);
    items.push({
      id: g.id,
      kind: 'custom',
      badge: strat.domain,
      title: g.target ? `${g.title} (${g.target})` : g.title,
      bestWay: `${strat.bestWay} Next move: ${strat.nextMove}`,
      cite: strat.cite,
      taskText: strat.taskText,
      actionLabel: '+ Add Step to Tasks'
    });
  });

  return items;
}

function generateCoachReply(text) {
  const q = text.toLowerCase();
  const open = state.tasks.filter(t => !t.done);
  const urgent = open.filter(t => t.priority === 'urgent');
  const next = urgent[0] || open.find(t => t.energy <= state.energy) || open[0];
  const mealTotals = getMealsTotals();
  const dueSoon = [...state.assignments].filter(a => a.progress < 100).sort((a, b) => a.dueDays - b.dueDays)[0];
  const opener = state.user.coachingStyle === 'playful' ? "Okay brain, let's team up!" : state.user.coachingStyle === 'direct' ? "Cleanest next move:" : "I've got you — let's keep this gentle:";

  if (q.includes('goal') || q.includes('playbook') || q.includes('reach') || q.includes('hit my') || q.includes('strategy') || q.includes('best way')) {
    const pb = computeGoalPlaybook();
    return `${opener} Here are the best science-backed ways to hit your active goals right now:\n` +
      pb.map(p => `• **${p.badge} (${p.title}):** ${p.bestWay}`).join('\n');
  }
  if (q.includes('pick') || q.includes('paralyzed') || q.includes('stuck') || q.includes('start')) {
    if (!next) return `${opener} Your list is clear! Drink water, stretch, and enjoy the breathing room.`;
    return `${opener} Skip the whole list and touch **"${next.title}"** (~${next.minutes}m). Spend 2 minutes setting up only. Stopping after 2 minutes still counts.`;
  }
  if (q.includes('break down') || q.includes('hardest')) {
    const h = [...open].sort((a, b) => b.minutes - a.minutes)[0];
    if (!h) return `${opener} No heavy tasks open right now!`;
    return `${opener} Shrink **"${h.title}"**:\n1. Open the materials & write a messy placeholder title (2m).\n2. Do just the easiest 20%.\n3. Save and log the win. (Tap the wand icon in **Home → Tasks** to attach these steps.)`;
  }
  if (q.includes('2 hour') || q.includes('plan')) {
    return `${opener} Realistic 2-hour block:\n• 0:00–0:20 — **${next?.title || 'Quick win'}**\n• 0:20–0:25 — Water + stretch\n• 0:25–0:55 — **${dueSoon?.title || 'Focused task'}**\n• 0:55–1:10 — Protein snack reset\n• 1:10–1:35 — 25m Sprint\n• 1:35–2:00 — Buffer & wrap-up.`;
  }
  if (q.includes('school') || q.includes('due')) {
    if (!dueSoon) return `${opener} Every assignment looks complete!`;
    return `${opener} Nearest deadline: **${dueSoon.title}** (due in ${dueSoon.dueDays}d, ${dueSoon.progress}% done). Spread target today: **${computeStudySpread()[0].mins} min**.`;
  }
  if (q.includes('protein') || q.includes('meal') || q.includes('snack')) {
    const rem = Math.max(0, state.proteinGoal - mealTotals.protein);
    return `${opener} You're at **${mealTotals.protein}g protein** (${rem}g to go). Easy picks: Greek yogurt (18g), breakfast sausage links (13g), almonds (6g), pecans (3g), or a shake (25g).`;
  }
  if (q.includes('decide') || q.includes('choose')) {
    if (!next) return `${opener} Your list is clear — rest counts!`;
    return `${opener} I'll hold the decision for you: do **"${next.title}"** for just 5 minutes. Everything else is muted until that timer rings.`;
  }
  if (q.includes('sensory') || q.includes('overload') || q.includes('loud')) {
    return `${opener} Instant sensory triage:
1. Lower noise or swap to **Brown Noise**.
2. Dim light / close extra tabs.
3. Check temperature, tight sleeves, or hunger.
4. Give yourself 3 minutes in **Wellness → Breathe & Reset**.`;
  }
  if (q.includes('time blind') || q.includes('leave') || q.includes('late')) {
    const lt = calcLeaveTimes();
    return `${opener} Based on your Leave-Time Planner, start getting ready at **${lt.prep}** and head out by **${lt.leave}** (includes your ${state.leavePlanner.bufferMins}m buffer). Adjust it in **Home → Schedule**.`;
  }
  if (q.includes('survival')) {
    state.supportMode = 'survival'; saveState();
    return `${opener} I've switched you to **Survival Mode**. Water, food, meds, and rest are the whole checklist right now.`;
  }
  if (q.includes('wind down') || q.includes('sleep')) {
    return `${opener} Dump open loops in **Home → Brain Dump**, sip water, dim screens, and launch the **Evening Wind-Down** routine.`;
  }
  return `${opener} Energy is **${state.energy}/5** with **${open.length} open task(s)** (${urgent.length} urgent). Pick one tiny win or launch a 15-minute sprint in **Wellness → Focus**.`;
}

const ND_PROFILES = {
  adhd: { label: 'ADHD', desc: '15-min sprints, gentle nudges & Brain Dump focus.', timerMins: 15, mode: 'gentle' },
  audhd: { label: 'Autism / AuDHD', desc: 'Predictable routines, calm blue & low-sensory feel.', theme: 'calm', reducedMotion: true, mode: 'standard' },
  burnout: { label: 'Anxiety / Burnout', desc: 'Lower activation bar, 10-min starts & gentle pacing.', timerMins: 10, mode: 'survival' },
  dyslexia: { label: 'Dyslexia / Visual', desc: 'Larger readable text & concise layouts.', fontSize: 'large' },
  timeblind: { label: 'Time Blindness', desc: 'Shorter blocks, visible timer & hard-stop cues.', timerMins: 15, mode: 'gentle' },
  exploring: { label: 'Mixed / Exploring', desc: 'Balanced calm defaults you can tweak anytime.', timerMins: 20, mode: 'standard' }
};

const AGE_BRACKETS = {
  unspecified: { label: 'Prefer not to say', sleepHrs: 7.5, sprintMins: 20, hint: 'Balanced defaults you can adjust anytime.' },
  teen_13_17: { label: '13–17', sleepHrs: 8.5, sprintMins: 15, hint: 'Gentle maintenance fuel (no aggressive cuts), 8.5h sleep goal & shorter 15m sprints.' },
  young_adult_18_25: { label: '18–25', sleepHrs: 8.0, sprintMins: 20, hint: 'Balanced recovery, 8h sleep goal & flexible pacing for study/early work.' },
  adult_26_39: { label: '26–39', sleepHrs: 7.5, sprintMins: 20, hint: 'Standard progressive training & energy-aware scheduling.' },
  midlife_40_54: { label: '40–54', sleepHrs: 7.5, sprintMins: 20, hint: '+Protein support for lean mass, auto-deload enabled & extra joint-prep care.' },
  older_55_plus: { label: '55+', sleepHrs: 7.5, sprintMins: 20, hint: 'Joint-friendly set volume, +protein support, auto-deload, larger text & calmer motion.' }
};

const LIFE_STAGES = [
  { id: 'student', label: 'Student' },
  { id: 'working', label: 'Working' },
  { id: 'shift_worker', label: 'Shift Worker' },
  { id: 'caregiver', label: 'Caregiver' },
  { id: 'entrepreneur', label: 'Self-Employed' },
  { id: 'retired', label: 'Retired' }
];

const ACTIVITY_LEVELS = {
  sedentary: 'Mostly seated / desk',
  light: 'Lightly active (walks / errands)',
  moderate: 'Moderately active (on feet sometimes)',
  active: 'Very active (physical job / daily movement)'
};

const ND_THEMES = [
  { id: 'calm', label: 'Calm Blue', desc: 'Low-stim default', color: '#3b6e8c' },
  { id: 'emerald', label: 'Emerald Sage', desc: 'Grounded calm', color: '#3f846f' },
  { id: 'amber', label: 'Amber Warm', desc: 'Low-glare focus', color: '#b87c32' },
  { id: 'lavender', label: 'Soft Lavender', desc: 'Evening / sensory rest', color: '#6f5d96' },
  { id: 'cream', label: 'Dyslexia Cream', desc: 'Warm paper tint', color: '#5a6b52' },
  { id: 'forest', label: 'Deep Forest', desc: 'Burnout recovery', color: '#3b6b4c' },
  { id: 'ocean', label: 'Quiet Mist', desc: 'Brain-fog clarity', color: '#2f7a85' },
  { id: 'rose', label: 'Muted Clay', desc: 'Gentle warmth', color: '#9a5d5b' },
  { id: 'mono', label: 'Low-Stim Mono', desc: 'Zero color noise', color: '#3f4a59' },
  { id: 'sepia', label: 'Warm Sepia', desc: 'E-reader comfort', color: '#8a6239' },
  { id: 'peach', label: 'Soft Peach', desc: 'Warm eye-strain tint', color: '#b56c47' },
  { id: 'mint', label: 'Cool Mint', desc: 'Fresh low-glare lift', color: '#367d69' },
  { id: 'plum', label: 'Midnight Plum', desc: 'Twilight / night rest', color: '#6a4c82' },
  { id: 'irlen_mist', label: 'Irlen Mist', desc: 'Visual stress calm', color: '#4c6c8a' },
  { id: 'contrast', label: 'High Contrast', desc: 'Bold ADHD clarity', color: '#1b365d' }
];

const SENSORY_PREFS = {
  minimal: 'Minimal & low-stim (Calm Blue, reduced motion)',
  balanced: 'Balanced comfort',
  energizing: 'Warm & energizing (Amber accents)'
};

function applyNdTailoring(keys) {
  const list = Array.isArray(keys) && keys.length ? keys : ['exploring'];
  state.ndProfiles = list;
  if (list.includes('dyslexia')) state.user.fontSize = 'large';
  if (list.includes('audhd')) { state.user.theme = 'calm'; state.user.reducedMotion = true; }
  if (list.includes('burnout')) { state.supportMode = 'survival'; state.timer.workMins = 10; state.timer.secondsLeft = 600; }
  else if (list.includes('adhd') || list.includes('timeblind')) { state.supportMode = 'gentle'; state.timer.workMins = 15; state.timer.secondsLeft = 900; }
}

function getTailoringNotes(demo, ndKeys) {
  const d = demo || state.demographics || {};
  const list = Array.isArray(ndKeys) ? ndKeys : (state.ndProfiles || []);
  const notes = [];
  const ageMeta = AGE_BRACKETS[d.ageBracket] || AGE_BRACKETS.unspecified;
  if (d.ageBracket && d.ageBracket !== 'unspecified') {
    notes.push(`Age ${ageMeta.label} (${ageMeta.hint.split('.')[0]})`);
  }
  if (list.includes('burnout')) notes.push('Burnout (survival mode, 10m sprints)');
  else if (list.includes('adhd') || list.includes('timeblind')) notes.push('ADHD / Time-blind (gentle mode, 15m sprints)');
  if (list.includes('dyslexia')) notes.push('Dyslexia (larger text)');
  if (list.includes('audhd')) notes.push('AuDHD (calm theme, low motion)');
  if (Array.isArray(d.lifeStage) && d.lifeStage.includes('caregiver')) notes.push('Caregiver (gentle pacing)');
  if (Array.isArray(d.lifeStage) && d.lifeStage.includes('shift_worker')) notes.push('Shift worker (leave-time focus)');
  if (d.sensoryPref === 'minimal') notes.push('Low-stim visuals');
  else if (d.sensoryPref === 'energizing') notes.push('Warm Amber theme');
  return notes;
}

function applyDemographicAndNdTailoring(demo, ndKeys) {
  const d = { ...DEFAULT_STATE.demographics, ...(demo || {}) };
  state.demographics = d;
  const ageMeta = AGE_BRACKETS[d.ageBracket] || AGE_BRACKETS.unspecified;
  state.user.sleepGoalHrs = ageMeta.sleepHrs;

  // Base sprint & support mode from age + life stage
  let sprint = ageMeta.sprintMins;
  if (Array.isArray(d.lifeStage) && d.lifeStage.includes('caregiver')) state.supportMode = 'gentle';
  state.timer.workMins = sprint;
  state.timer.secondsLeft = sprint * 60;

  // Visual / sensory defaults from age + sensory pref
  if (d.ageBracket === 'older_55_plus') {
    state.user.fontSize = 'large';
    state.user.reducedMotion = true;
    state.workoutCoach = { ...(state.workoutCoach || {}), autoDeload: true };
  } else if (d.ageBracket === 'midlife_40_54') {
    state.workoutCoach = { ...(state.workoutCoach || {}), autoDeload: true };
  }
  if (d.sensoryPref === 'minimal') {
    state.user.theme = 'calm';
    state.user.reducedMotion = true;
  } else if (d.sensoryPref === 'energizing') {
    state.user.theme = 'amber';
  }

  // Layer ND profile tailoring (preserves stronger burnout/adhd/dyslexia/audhd overrides)
  applyNdTailoring(ndKeys);

  // Cycle tracking opt-out
  if (d.tracksCycle === 'no') state.cyclePhase = '';
  else if (d.tracksCycle === 'yes' && !state.cyclePhase) state.cyclePhase = 'follicular';
}

function openOnboardingWizard(step = 1) {
  const TOTAL_STEPS = 5;
  const prevDemo = state.demographics || DEFAULT_STATE.demographics;
  const draft = state._obDraft || {
    name: state.user.name === 'Friend' ? '' : state.user.name,
    pronouns: prevDemo.pronouns || '',
    ageBracket: prevDemo.ageBracket || 'unspecified',
    lifeStage: Array.isArray(prevDemo.lifeStage) ? [...prevDemo.lifeStage] : [],
    tracksCycle: prevDemo.tracksCycle || 'ask',
    activityLevel: prevDemo.activityLevel || 'moderate',
    sensoryPref: prevDemo.sensoryPref || 'balanced',
    coachingStyle: state.user.coachingStyle || 'warm',
    ndProfiles: [...(state.ndProfiles || ['adhd'])],
    starterRoutines: [],
    quietEnabled: state.quietHours ? !!state.quietHours.enabled : true,
    goalKey: state.fitnessPrefs.goalKey || 'gain_weight',
    weightLb: state.fitnessPrefs.currentWeightLb || '',
    experience: state.fitnessPrefs.experience || 'beginner',
    daysPerWeek: state.fitnessPrefs.daysPerWeek || 3,
    gymKey: state.fitnessPrefs.gymKey || 'full_gym',
    focusAreas: Array.isArray(state.fitnessPrefs.focusAreas) ? [...state.fitnessPrefs.focusAreas].slice(0, 2) : [],
    noveltyMode: state.workoutCoach?.noveltyMode || 'balanced',
    autoProgress: state.workoutCoach?.autoProgress !== false,
    autoDeload: state.workoutCoach?.autoDeload !== false,
    smartSwaps: state.workoutCoach?.smartSwaps !== false,
    commuteMins: state.leavePlanner?.commuteMins ?? 25,
    prepMins: state.leavePlanner?.prepMins ?? 20,
    bufferMins: state.leavePlanner?.bufferMins ?? 15,
    workSite: state.workSchedule?.site || '',
    addFirstShift: false,
    shiftDay: 1,
    shiftStart: '',
    shiftEnd: '',
    courseCode: '',
    courseName: '',
    cyclePhase: 'skip',
    theme: state.user.theme || 'calm',
    darkMode: !!state.user.darkMode,
    autoTheme: !!state.user.autoTheme,
    reducedMotion: !!state.user.reducedMotion,
    fontSize: state.user.fontSize || 'normal',
    _visualTouched: false
  };
  state._obDraft = draft;

  // Smart pre-fill of visual comfort settings on Step 5 until user manually overrides
  if (step === 5 && !draft._visualTouched) {
    if (draft.ndProfiles.includes('dyslexia') || draft.ageBracket === 'older_55_plus') draft.fontSize = 'large';
    if (draft.ndProfiles.includes('audhd') || draft.ageBracket === 'older_55_plus' || draft.sensoryPref === 'minimal') draft.reducedMotion = true;
    if (draft.ndProfiles.includes('dyslexia')) draft.theme = 'cream';
    else if (draft.ndProfiles.includes('burnout')) draft.theme = 'forest';
    else if (draft.sensoryPref === 'minimal') draft.theme = 'mono';
    else if (draft.ndProfiles.includes('audhd')) draft.theme = 'calm';
    else if (draft.sensoryPref === 'energizing') draft.theme = 'amber';
  }

  const stepDots = [1, 2, 3, 4, 5].map(n => `<span class="h-1.5 flex-1 rounded-full ${n <= step ? 'bg-accent' : 'surface-muted'}"></span>`).join('');
  let body = '';
  if (step === 1) {
    body = `
      <div class="space-y-2.5">
        <p class="text-xs text-muted">Everything here is optional &amp; stays on your device — helps Aviva tailor sleep, pacing, nutrition, and tone.</p>
        <div class="grid grid-cols-[1fr_115px] gap-2">
          <div><label class="block text-[11px] font-semibold text-muted mb-1">First name</label><input id="ob-name" type="text" value="${escapeHtml(draft.name)}" placeholder="Optional" class="w-full px-3 py-2 rounded-xl text-sm" /></div>
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Pronouns</label><input id="ob-pronouns" type="text" value="${escapeHtml(draft.pronouns)}" placeholder="Optional" class="w-full px-2.5 py-2 rounded-xl text-sm" /></div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-[11px] font-semibold text-muted mb-1">Age Range</label>
            <select id="ob-age" class="w-full px-2.5 py-2 rounded-xl text-xs">${Object.entries(AGE_BRACKETS).map(([k, v]) => `<option value="${k}" ${draft.ageBracket === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-muted mb-1">Coaching Tone</label>
            <select id="ob-style" class="w-full px-2.5 py-2 rounded-xl text-xs">${Object.entries(COACHING_STYLES).map(([k, v]) => `<option value="${k}" ${draft.coachingStyle === k ? 'selected' : ''}>${typeof v === 'string' ? v : v.label}</option>`).join('')}</select>
          </div>
        </div>
        <div>
          <div class="text-[11px] font-semibold text-muted mb-1">Life Stage / Roles (optional)</div>
          <div class="flex flex-wrap gap-1.5">
            ${LIFE_STAGES.map(ls => {
              const on = draft.lifeStage.includes(ls.id);
              return `<button type="button" data-ob-life="${ls.id}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${on ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted text-muted'}">${ls.label}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="grid grid-cols-[1fr_auto] gap-2 items-center pt-0.5">
          <div>
            <label class="block text-[11px] font-semibold text-muted mb-1">Menstrual Cycle &amp; Symptom Tracking?</label>
            <select id="ob-trackcycle" class="w-full px-2.5 py-1.5 rounded-xl text-xs">
              <option value="ask" ${draft.tracksCycle === 'ask' ? 'selected' : ''}>Prefer not to say</option>
              <option value="yes" ${draft.tracksCycle === 'yes' ? 'selected' : ''}>Yes, track cycle &amp; symptoms</option>
              <option value="no" ${draft.tracksCycle === 'no' ? 'selected' : ''}>No thanks, keep it hidden</option>
            </select>
          </div>
          <label class="flex items-center gap-1.5 text-[11px] pt-4 cursor-pointer"><input id="ob-quiet" type="checkbox" ${draft.quietEnabled ? 'checked' : ''} class="rounded" /><span>Quiet hours</span></label>
        </div>
      </div>`;
  } else if (step === 2) {
    body = `
      <div class="space-y-3">
        <p class="text-xs text-muted">Select any profiles that fit — combined with your age, Aviva tailors timers, sensory defaults &amp; coaching tone.</p>
        <div class="grid grid-cols-1 gap-2">
          ${Object.entries(ND_PROFILES).map(([k, p]) => {
            const active = draft.ndProfiles.includes(k);
            return `<button type="button" data-ob-nd="${k}" class="text-left p-2.5 rounded-xl border transition ${active ? 'border-accent bg-accent-soft' : 'border-theme surface-muted'}">
              <div class="text-xs font-bold flex items-center justify-between"><span>${p.label}</span>${active ? '<span class="text-accent">✓</span>' : ''}</div>
              <div class="text-[11px] text-muted mt-0.5">${p.desc}</div>
            </button>`;
          }).join('')}
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">Sensory Comfort</label>
          <select id="ob-sensory" class="w-full px-2.5 py-2 rounded-xl text-xs">${Object.entries(SENSORY_PREFS).map(([k, lbl]) => `<option value="${k}" ${draft.sensoryPref === k ? 'selected' : ''}>${lbl}</option>`).join('')}</select>
        </div>
        <div class="pt-1 border-t border-theme">
          <div class="text-[11px] font-semibold text-muted mb-1.5">Add starter neurodivergent-friendly routines? (Optional)</div>
          <div class="flex flex-wrap gap-1.5">
            ${(typeof ND_ROUTINE_TEMPLATES !== 'undefined' ? ND_ROUTINE_TEMPLATES : []).map(tpl => {
              const on = draft.starterRoutines.includes(tpl.id);
              return `<button type="button" data-ob-tpl="${tpl.id}" class="px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition ${on ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted text-muted'}">${escapeHtml(tpl.name)} · ${tpl.minutes}m</button>`;
            }).join('')}
          </div>
        </div>
      </div>`;
  } else if (step === 3) {
    const ageHint = draft.ageBracket !== 'unspecified' ? (AGE_BRACKETS[draft.ageBracket]?.hint || '') : '';
    body = `
      <div class="space-y-2.5">
        <p class="text-xs text-muted">Powers your 98-move workout rotation, fresh warm-ups, smart progression &amp; nutrition targets.</p>
        ${ageHint ? `<div class="p-2 rounded-xl bg-accent-soft border border-accent/20 text-[11px] text-muted"><strong class="text-accent">Age tailoring active:</strong> ${escapeHtml(ageHint)}</div>` : ''}
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Body Goal</label><select id="ob-goal" class="w-full px-2.5 py-2 rounded-xl text-xs">${Object.entries(BODY_GOALS).map(([k, v]) => `<option value="${k}" ${draft.goalKey === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Daily Activity</label><select id="ob-activity" class="w-full px-2.5 py-2 rounded-xl text-xs">${Object.entries(ACTIVITY_LEVELS).map(([k, lbl]) => `<option value="${k}" ${draft.activityLevel === k ? 'selected' : ''}>${lbl}</option>`).join('')}</select></div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Current Weight (lb)</label><input id="ob-wt" type="number" step="0.5" value="${escapeHtml(draft.weightLb)}" placeholder="Optional" class="w-full px-3 py-2 rounded-xl text-xs" /></div>
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Days / Week</label><select id="ob-days" class="w-full px-2.5 py-2 rounded-xl text-xs">${[2,3,4,5].map(d => `<option value="${d}" ${Number(draft.daysPerWeek) === d ? 'selected' : ''}>${d} days/wk</option>`).join('')}</select></div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Experience</label><select id="ob-exp" class="w-full px-2.5 py-2 rounded-xl text-xs"><option value="beginner" ${draft.experience === 'beginner' ? 'selected' : ''}>Beginner</option><option value="intermediate" ${draft.experience === 'intermediate' ? 'selected' : ''}>Intermediate</option><option value="advanced" ${draft.experience === 'advanced' ? 'selected' : ''}>Advanced</option></select></div>
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Gym / Equipment</label><select id="ob-gym" class="w-full px-2.5 py-2 rounded-xl text-xs">${Object.entries(GYM_PROFILES).map(([k, v]) => `<option value="${k}" ${draft.gymKey === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">Variety &amp; Rotation</label>
          <select id="ob-novelty" class="w-full px-2.5 py-2 rounded-xl text-xs">
            <option value="balanced" ${draft.noveltyMode === 'balanced' ? 'selected' : ''}>Balanced (PR tracking + fresh moves)</option>
            <option value="high" ${draft.noveltyMode === 'high' ? 'selected' : ''}>High Novelty (No repeats for ADHD boredom)</option>
            <option value="consistent" ${draft.noveltyMode === 'consistent' ? 'selected' : ''}>Consistent (Same core lifts)</option>
          </select>
        </div>
        <div>
          <div class="text-[11px] font-semibold text-muted mb-1">Focus Areas (optional, up to 2)</div>
          <div class="flex flex-wrap gap-1.5">
            ${(typeof FOCUS_AREAS !== 'undefined' ? FOCUS_AREAS : []).map(area => {
              const on = draft.focusAreas.includes(area);
              return `<button type="button" data-ob-focus="${area}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${on ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted text-muted'}">${area}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2 pt-0.5 text-[11px]">
          <label class="flex items-center gap-1.5 cursor-pointer"><input id="ob-ap" type="checkbox" ${draft.autoProgress ? 'checked' : ''} class="rounded" /><span>Auto-progress</span></label>
          <label class="flex items-center gap-1.5 cursor-pointer"><input id="ob-ad" type="checkbox" ${draft.autoDeload ? 'checked' : ''} class="rounded" /><span>Auto-deload</span></label>
          <label class="flex items-center gap-1.5 cursor-pointer"><input id="ob-ss" type="checkbox" ${draft.smartSwaps ? 'checked' : ''} class="rounded" /><span>Smart swaps</span></label>
        </div>
      </div>`;
  } else if (step === 4) {
    const dayOpts = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d, i) => `<option value="${i}" ${Number(draft.shiftDay) === i ? 'selected' : ''}>${d}</option>`).join('');
    body = `
      <div class="space-y-3">
        <p class="text-xs text-muted">Everything here is optional and stays 100% on your device. You can edit all of these anytime in Home, School &amp; Cycle.</p>
        <div class="p-2.5 rounded-xl border border-theme surface-muted space-y-2">
          <div class="text-[11px] font-bold">Leave-Time Defaults (minutes)</div>
          <div class="grid grid-cols-3 gap-2">
            <div><label class="block text-[10px] text-muted mb-0.5">Commute</label><input id="ob-commute" type="number" min="0" max="180" value="${escapeHtml(draft.commuteMins)}" class="w-full px-2 py-1.5 rounded-lg text-xs" /></div>
            <div><label class="block text-[10px] text-muted mb-0.5">Prep</label><input id="ob-prep" type="number" min="0" max="120" value="${escapeHtml(draft.prepMins)}" class="w-full px-2 py-1.5 rounded-lg text-xs" /></div>
            <div><label class="block text-[10px] text-muted mb-0.5">Buffer</label><input id="ob-buffer" type="number" min="0" max="90" value="${escapeHtml(draft.bufferMins)}" class="w-full px-2 py-1.5 rounded-lg text-xs" /></div>
          </div>
          <input id="ob-worksite" type="text" value="${escapeHtml(draft.workSite)}" placeholder="Optional work site label (leave blank if none)" class="w-full px-2.5 py-1.5 rounded-lg text-xs" />
          <label class="flex items-center gap-2 text-[11px] cursor-pointer"><input id="ob-addshift" type="checkbox" ${draft.addFirstShift ? 'checked' : ''} class="rounded" /><span>Add a first shift for Leave-Time sync</span></label>
          <div id="ob-shift-row" class="${draft.addFirstShift ? 'grid' : 'hidden'} grid-cols-3 gap-2">
            <select id="ob-sday" class="px-2 py-1.5 rounded-lg text-xs">${dayOpts}</select>
            <input id="ob-sstart" type="time" value="${escapeHtml(draft.shiftStart)}" class="px-2 py-1.5 rounded-lg text-xs" />
            <input id="ob-send" type="time" value="${escapeHtml(draft.shiftEnd)}" class="px-2 py-1.5 rounded-lg text-xs" />
          </div>
        </div>
        <div class="p-2.5 rounded-xl border border-theme surface-muted space-y-2">
          <div class="text-[11px] font-bold">School Course (Optional)</div>
          <div class="grid grid-cols-[100px_1fr] gap-2">
            <input id="ob-ccode" type="text" value="${escapeHtml(draft.courseCode)}" placeholder="Code" class="px-2.5 py-1.5 rounded-lg text-xs" />
            <input id="ob-cname" type="text" value="${escapeHtml(draft.courseName)}" placeholder="Course name (optional)" class="px-2.5 py-1.5 rounded-lg text-xs" />
          </div>
        </div>
        <div class="p-2.5 rounded-xl border border-theme surface-muted space-y-1.5">
          <label class="block text-[11px] font-bold">Cycle &amp; Symptom Tracking (Optional)</label>
          ${draft.tracksCycle === 'no' ? `<p class="text-[11px] text-muted">Skipped — you chose not to track cycle right now. You can turn this on anytime in Wellness → Cycle.</p>` : `
          <select id="ob-cycle" class="w-full px-2.5 py-1.5 rounded-lg text-xs">
            <option value="skip" ${draft.cyclePhase === 'skip' ? 'selected' : ''}>Skip / not tracking right now</option>
            <option value="menstrual" ${draft.cyclePhase === 'menstrual' ? 'selected' : ''}>Menstrual (bleed days — autoregulate by symptoms)</option>
            <option value="follicular" ${draft.cyclePhase === 'follicular' ? 'selected' : ''}>Follicular (early-to-mid cycle)</option>
            <option value="ovulatory" ${draft.cyclePhase === 'ovulatory' ? 'selected' : ''}>Ovulatory (mid-cycle transition)</option>
            <option value="luteal" ${draft.cyclePhase === 'luteal' ? 'selected' : ''}>Luteal (late cycle — track personal symptoms)</option>
          </select>
          <p class="text-[10px] text-muted">Apple Health import (export.xml / Shortcut link) is ready anytime inside Wellness → Cycle and Workouts → Body.</p>`}
        </div>
      </div>`;
  } else {
    const novLabel = draft.noveltyMode === 'high' ? 'High Novelty' : draft.noveltyMode === 'consistent' ? 'Consistent' : 'Balanced';
    const tailorNotes = getTailoringNotes(draft, draft.ndProfiles);
    const extraParts = [
      draft.starterRoutines.length ? `${draft.starterRoutines.length} starter routine${draft.starterRoutines.length === 1 ? '' : 's'}` : null,
      `${novLabel} workouts`,
      draft.focusAreas.length ? `Focus: ${draft.focusAreas.join(' + ')}` : null,
      draft.addFirstShift && draft.shiftStart && draft.shiftEnd ? '1 work shift synced' : null,
      draft.courseCode ? `Course ${draft.courseCode.toUpperCase()}` : null,
      draft.tracksCycle !== 'no' && draft.cyclePhase !== 'skip' ? `Cycle: ${draft.cyclePhase}` : null
    ].filter(Boolean);
    const allNotes = [...tailorNotes, ...extraParts];
    body = `
      <div class="space-y-3">
        <p class="text-xs text-muted">Pre-tuned from your age, neurodivergent &amp; sensory choices. Tweak anything below before launching.</p>
        <div class="grid grid-cols-3 gap-2">
          ${ND_THEMES.map(t => `<button type="button" data-ob-theme="${t.id}" class="p-2 rounded-xl text-left border transition ${draft.theme === t.id ? 'border-accent bg-accent-soft' : 'border-theme surface-muted'}"><div class="flex items-center gap-1.5 text-[11px] font-semibold"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${t.color}"></span><span class="truncate">${t.label}</span></div><div class="text-[9.5px] text-muted mt-0.5 truncate">${t.desc}</div></button>`).join('')}
        </div>
        <label class="flex items-center justify-between text-xs cursor-pointer p-2 rounded-xl surface-muted border border-theme"><span><strong class="block text-[11px]">Auto-Theme (Smart)</strong><span class="text-[10px] text-muted">Shifts by time, energy, tab &amp; quiet hours</span></span><input id="ob-autotheme" type="checkbox" ${draft.autoTheme ? 'checked' : ''} class="rounded" /></label>
        <label class="flex items-center justify-between text-xs cursor-pointer"><span>Dark Mode</span><input id="ob-dark" type="checkbox" ${draft.darkMode ? 'checked' : ''} class="rounded" /></label>
        <label class="flex items-center justify-between text-xs cursor-pointer"><span>Reduced Motion (stops SVG loops)</span><input id="ob-motion" type="checkbox" ${draft.reducedMotion ? 'checked' : ''} class="rounded" /></label>
        <label class="flex items-center justify-between text-xs cursor-pointer"><span>Larger Text</span><input id="ob-font" type="checkbox" ${draft.fontSize === 'large' ? 'checked' : ''} class="rounded" /></label>
        <div class="p-2.5 rounded-xl bg-accent-soft border border-accent/20 text-[11px]">
          <div class="font-bold text-accent mb-0.5">Personalized across all 6 tabs:</div>
          <div class="text-muted">${escapeHtml(allNotes.join(' · '))}. Fuel targets, fresh warm-ups &amp; cross-tab brain sync automatically on launch.</div>
        </div>
      </div>`;
  }

  openDetailModal(`Welcome to Aviva · Step ${step} of ${TOTAL_STEPS}`, `
    <div class="space-y-4">
      <div class="flex gap-1.5">${stepDots}</div>
      ${body}
      <div class="flex items-center justify-between pt-2 border-t border-theme gap-2">
        ${step > 1 ? `<button type="button" id="ob-back" class="px-4 py-2 rounded-xl text-xs font-semibold surface-muted">Back</button>` : `<button type="button" id="ob-skip" class="px-3 py-2 rounded-xl text-xs font-semibold text-muted hover:opacity-80">Skip for now</button>`}
        ${step < TOTAL_STEPS ? `<button type="button" id="ob-next" class="px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Next</button>` : `<button type="button" id="ob-finish" class="px-5 py-2 rounded-xl text-xs font-semibold bg-sage-500 text-white">Save Profile &amp; Launch</button>`}
      </div>
    </div>`);

  const capture = () => {
    if (step === 1) {
      draft.name = document.getElementById('ob-name')?.value.trim() || '';
      draft.pronouns = document.getElementById('ob-pronouns')?.value.trim() || '';
      draft.ageBracket = document.getElementById('ob-age')?.value || 'unspecified';
      draft.coachingStyle = document.getElementById('ob-style')?.value || 'warm';
      draft.tracksCycle = document.getElementById('ob-trackcycle')?.value || 'ask';
      draft.quietEnabled = !!document.getElementById('ob-quiet')?.checked;
    } else if (step === 2) {
      draft.sensoryPref = document.getElementById('ob-sensory')?.value || 'balanced';
    } else if (step === 3) {
      draft.goalKey = document.getElementById('ob-goal')?.value || 'gain_weight';
      draft.activityLevel = document.getElementById('ob-activity')?.value || 'moderate';
      draft.weightLb = document.getElementById('ob-wt')?.value.trim() || '';
      draft.daysPerWeek = Number(document.getElementById('ob-days')?.value) || 3;
      draft.experience = document.getElementById('ob-exp')?.value || 'beginner';
      draft.gymKey = document.getElementById('ob-gym')?.value || 'full_gym';
      draft.noveltyMode = document.getElementById('ob-novelty')?.value || 'balanced';
      draft.autoProgress = !!document.getElementById('ob-ap')?.checked;
      draft.autoDeload = !!document.getElementById('ob-ad')?.checked;
      draft.smartSwaps = !!document.getElementById('ob-ss')?.checked;
    } else if (step === 4) {
      const c = Number(document.getElementById('ob-commute')?.value);
      const p = Number(document.getElementById('ob-prep')?.value);
      const b = Number(document.getElementById('ob-buffer')?.value);
      draft.commuteMins = Number.isFinite(c) && c >= 0 ? c : 25;
      draft.prepMins = Number.isFinite(p) && p >= 0 ? p : 20;
      draft.bufferMins = Number.isFinite(b) && b >= 0 ? b : 15;
      draft.workSite = document.getElementById('ob-worksite')?.value.trim() || '';
      draft.addFirstShift = !!document.getElementById('ob-addshift')?.checked;
      draft.shiftDay = Number(document.getElementById('ob-sday')?.value ?? 1);
      draft.shiftStart = document.getElementById('ob-sstart')?.value || '';
      draft.shiftEnd = document.getElementById('ob-send')?.value || '';
      draft.courseCode = document.getElementById('ob-ccode')?.value.trim() || '';
      draft.courseName = document.getElementById('ob-cname')?.value.trim() || '';
      if (draft.tracksCycle !== 'no') draft.cyclePhase = document.getElementById('ob-cycle')?.value || 'skip';
      else draft.cyclePhase = 'skip';
    } else if (step === 5) {
      draft.autoTheme = !!document.getElementById('ob-autotheme')?.checked;
      draft.darkMode = !!document.getElementById('ob-dark')?.checked;
      draft.reducedMotion = !!document.getElementById('ob-motion')?.checked;
      draft.fontSize = document.getElementById('ob-font')?.checked ? 'large' : 'normal';
    }
  };

  document.querySelectorAll('[data-ob-life]').forEach(b => b.addEventListener('click', () => {
    capture();
    const id = b.dataset.obLife;
    if (draft.lifeStage.includes(id)) draft.lifeStage = draft.lifeStage.filter(x => x !== id);
    else draft.lifeStage.push(id);
    openOnboardingWizard(1);
  }));
  document.querySelectorAll('[data-ob-nd]').forEach(b => b.addEventListener('click', () => {
    capture();
    const k = b.dataset.obNd;
    if (draft.ndProfiles.includes(k)) {
      if (draft.ndProfiles.length > 1) draft.ndProfiles = draft.ndProfiles.filter(x => x !== k);
    } else draft.ndProfiles.push(k);
    draft._visualTouched = false;
    openOnboardingWizard(2);
  }));
  document.querySelectorAll('[data-ob-tpl]').forEach(b => b.addEventListener('click', () => {
    capture();
    const id = b.dataset.obTpl;
    if (draft.starterRoutines.includes(id)) draft.starterRoutines = draft.starterRoutines.filter(x => x !== id);
    else draft.starterRoutines.push(id);
    openOnboardingWizard(2);
  }));
  document.querySelectorAll('[data-ob-focus]').forEach(b => b.addEventListener('click', () => {
    capture();
    const area = b.dataset.obFocus;
    if (draft.focusAreas.includes(area)) draft.focusAreas = draft.focusAreas.filter(x => x !== area);
    else if (draft.focusAreas.length < 2) draft.focusAreas.push(area);
    else draft.focusAreas = [draft.focusAreas[1], area];
    openOnboardingWizard(3);
  }));
  document.getElementById('ob-addshift')?.addEventListener('change', e => {
    const row = document.getElementById('ob-shift-row');
    if (row) { row.classList.toggle('hidden', !e.target.checked); row.classList.toggle('grid', !!e.target.checked); }
  });
  document.querySelectorAll('[data-ob-theme]').forEach(b => b.addEventListener('click', () => {
    capture();
    draft._visualTouched = true;
    draft.theme = b.dataset.obTheme;
    openOnboardingWizard(5);
  }));
  ['ob-dark', 'ob-motion', 'ob-font'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => { draft._visualTouched = true; });
  });
  document.getElementById('ob-skip')?.addEventListener('click', () => { state.onboarded = true; delete state._obDraft; saveState(); closeDetailModal(); });
  document.getElementById('ob-back')?.addEventListener('click', () => { capture(); openOnboardingWizard(step - 1); });
  document.getElementById('ob-next')?.addEventListener('click', () => { capture(); openOnboardingWizard(step + 1); });
  document.getElementById('ob-finish')?.addEventListener('click', () => {
    capture();
    state.user.name = draft.name || 'Friend';
    state.user.coachingStyle = draft.coachingStyle;
    state.quietHours = { enabled: draft.quietEnabled, start: '22:00', end: '08:00' };

    const demoPayload = {
      ageBracket: draft.ageBracket || 'unspecified',
      pronouns: draft.pronouns || '',
      lifeStage: Array.isArray(draft.lifeStage) ? [...draft.lifeStage] : [],
      tracksCycle: draft.tracksCycle || 'ask',
      activityLevel: draft.activityLevel || 'moderate',
      sensoryPref: draft.sensoryPref || 'balanced'
    };

    // Apply demographic + age + sensory + ND tailoring first
    applyDemographicAndNdTailoring(demoPayload, draft.ndProfiles);

    // Apply explicit Step 5 visual comfort preferences
    state.user.theme = draft.theme;
    state.user.autoTheme = !!draft.autoTheme;
    state.user.darkMode = draft.darkMode;
    state.user.reducedMotion = draft.reducedMotion;
    state.user.fontSize = draft.fontSize;

    // Add selected ND starter routines (avoid duplicates)
    if (Array.isArray(draft.starterRoutines) && draft.starterRoutines.length && typeof ND_ROUTINE_TEMPLATES !== 'undefined') {
      draft.starterRoutines.forEach(tid => {
        const tpl = ND_ROUTINE_TEMPLATES.find(t => t.id === tid);
        if (tpl && !state.routines.some(r => r.name.toLowerCase() === tpl.name.toLowerCase())) {
          state.routines.push({ id: 'rt-' + tid + '-' + Date.now().toString(36), name: tpl.name, minutes: tpl.minutes, steps: [...tpl.steps] });
        }
      });
    }

    // Workouts, novelty & smart trainer
    state.fitnessPrefs.goalKey = draft.goalKey;
    state.fitnessPrefs.goal = (BODY_GOALS[draft.goalKey] || BODY_GOALS.gain_weight).label;
    const wtNum = Number(draft.weightLb);
    state.fitnessPrefs.currentWeightLb = (wtNum >= 60 && wtNum <= 500) ? wtNum : '';
    state.fitnessPrefs.experience = draft.experience;
    state.fitnessPrefs.daysPerWeek = draft.daysPerWeek;
    state.fitnessPrefs.gymKey = draft.gymKey;
    state.fitnessPrefs.equipment = (GYM_PROFILES[draft.gymKey] || GYM_PROFILES.full_gym).mode;
    state.fitnessPrefs.customEquipment = [...getActiveEquipmentList(state.fitnessPrefs)];
    state.fitnessPrefs.focusAreas = Array.isArray(draft.focusAreas) ? draft.focusAreas.slice(0, 2) : [];
    const forceAutoDeload = draft.ageBracket === 'midlife_40_54' || draft.ageBracket === 'older_55_plus';
    state.workoutCoach = {
      ...(state.workoutCoach || {}),
      autoProgress: !!draft.autoProgress,
      autoDeload: forceAutoDeload ? true : !!draft.autoDeload,
      smartSwaps: !!draft.smartSwaps,
      noveltyMode: draft.noveltyMode || 'balanced'
    };

    // Leave-time & optional work shift (strictly user-entered, zero defaults)
    state.leavePlanner = {
      ...(state.leavePlanner || {}),
      commuteMins: draft.commuteMins,
      prepMins: draft.prepMins,
      bufferMins: draft.bufferMins
    };
    if (!state.workSchedule) state.workSchedule = { site: '', shifts: [] };
    if (draft.workSite) state.workSchedule.site = draft.workSite;
    if (draft.addFirstShift && draft.shiftStart && draft.shiftEnd) {
      state.workSchedule.shifts.push({ id: 'ws-' + Date.now(), day: Number(draft.shiftDay) || 0, start: draft.shiftStart, end: draft.shiftEnd, label: 'Shift', active: true });
      state.workSchedule.shifts.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
      state.leavePlanner.arriveAt = draft.shiftStart;
    }

    // Optional first school course
    if (draft.courseCode) {
      const code = draft.courseCode.toUpperCase();
      if (!state.courses.some(c => c.code.toUpperCase() === code)) {
        state.courses.push({ id: 'c-' + Date.now(), code, name: draft.courseName || code, color: '#3b6e8c' });
      }
    }

    // Optional cycle phase
    if (draft.tracksCycle === 'no') state.cyclePhase = '';
    else if (draft.cyclePhase && draft.cyclePhase !== 'skip') state.cyclePhase = draft.cyclePhase;

    // Sync Fuel & Meals targets (now age + activity aware) + regenerate workout & fresh warm-ups
    const targets = getPersonalizedTargets(state.fitnessPrefs);
    state.calorieGoal = targets.calTarget;
    state.proteinGoal = targets.proTarget;
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset);
    state.workoutCheckoffs = {};
    state.onboarded = true;
    delete state._obDraft;
    saveState();
    closeDetailModal();
    showToast(`Welcome, ${state.user.name}! Tailored for your profile & synced across all 6 tabs.`);
    render();
  });
}

/* ---------------- UNIFIED CROSS-TAB BRAIN ENGINE ---------------- */
function getBrainContext() {
  const now = new Date();
  const hour = now.getHours();
  const todayKey = now.toISOString().slice(0, 10);

  // Work & Leave-Time signals
  const nextShift = typeof getNextWorkShift === 'function' ? getNextWorkShift() : null;
  let hoursToShift = null;
  if (nextShift) {
    const [sh, sm] = String(nextShift.start || '00:00').split(':').map(Number);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const startMins = sh * 60 + sm;
    const totalDiff = nextShift.dayDiff * 1440 + (startMins - nowMins);
    hoursToShift = Math.max(0, Number((totalDiff / 60).toFixed(1)));
  }
  const isPreShiftWindow = hoursToShift !== null && hoursToShift <= 3;
  const leaveTime = typeof calcLeaveTimes === 'function' ? calcLeaveTimes().leave : '';

  // Cycle & Recovery signals
  const cycleMap = { menstrual: 'survival', follicular: 'standard', ovulatory: 'standard', luteal: 'gentle' };
  const phase = state.cyclePhase || 'follicular';
  const suggestedMode = cycleMap[phase] || 'standard';
  const sleepLow = state.sleepHoursBand === 'low';
  const lowEnergy = (Number(state.energy) || 3) <= 2 || state.workoutCheckinMood === 'Low Battery' || state.workoutCoach?.lastEffort === 'Wiped Out';
  const deloadActive = !!state.workoutCoach?.deloadActive;

  // Fuel & Macros signals
  const totals = typeof getMealsTotals === 'function' ? getMealsTotals() : { cal: 0, protein: 0 };
  const targets = typeof getMacroTargets === 'function' ? getMacroTargets() : { cal: 2000, protein: 120 };
  const calPct = targets.cal ? Math.min(100, Math.round((totals.cal / targets.cal) * 100)) : 0;
  const proLeft = Math.max(0, targets.protein - totals.protein);
  const calLeft = Math.max(0, targets.cal - totals.cal);
  const medFuelRisk = state.user?.medCheck === 'Taken' && hour >= 14 && calPct < 35;

  // Workout signals
  const setsTotal = (state.currentWorkout || []).reduce((s, ex) => s + ensureCheckoffs(ex).length, 0);
  const setsDone = (state.currentWorkout || []).reduce((s, ex) => s + ensureCheckoffs(ex).filter(Boolean).length, 0);
  const doneToday = !!state.bodyCheck?.moved;
  const readyUpCount = typeof getSmartExRecommendation === 'function'
    ? (state.currentWorkout || []).filter(ex => getSmartExRecommendation(ex)?.action === 'up').length
    : 0;

  // School signals
  const openAssigns = (state.assignments || []).filter(a => a.status !== 'Submitted').slice().sort((a, b) => (Number(a.dueDays) || 0) - (Number(b.dueDays) || 0));
  const overdueCount = openAssigns.filter(a => Number(a.dueDays) < 0).length;
  const urgentAssign = openAssigns.find(a => Number(a.dueDays) <= 2) || null;

  // Focus signals
  const todaySprints = (state.focusHistory || []).filter(h => (h.date || '').slice(0, 10) === todayKey);
  const todayFocusMins = todaySprints.reduce((a, b) => a + (Number(b.minutes) || 0), 0);

  // Tasks signals
  const openTasks = (state.tasks || []).filter(t => !t.done);
  const quickWin = openTasks.slice().sort((a, b) => (Number(a.minutes) || 15) - (Number(b.minutes) || 15))[0] || null;

  // Single highest-priority calm cross-tab recommendation
  let priority = null;
  if (isPreShiftWindow) {
    priority = { kind: 'shift', text: `Shift in ${hoursToShift}h — leave by ${leaveTime}. Keep focus light & grab easy fuel.`, cta: 'Schedule', action: 'home:schedule' };
  } else if (medFuelRisk) {
    priority = { kind: 'fuel', text: `Meds logged & at ${calPct}% kcal past 2 PM — grab a quick safe meal (${proLeft}g P left).`, cta: 'Open Fuel', action: 'nav:meals' };
  } else if (overdueCount > 0 || (urgentAssign && Number(urgentAssign.dueDays) <= 1)) {
    const a = urgentAssign || openAssigns[0];
    priority = { kind: 'school', text: `${a.title} is ${Number(a.dueDays) < 0 ? 'overdue' : Number(a.dueDays) === 0 ? 'due today' : 'due tomorrow'} — knock out a quick sprint.`, cta: 'Start 15m', action: `assign:${a.id}` };
  } else if (sleepLow || lowEnergy) {
    priority = { kind: 'recovery', text: `Recovery day detected — workout sets trimmed & safe meals prioritized.`, cta: 'Safe Meals', action: 'meals:safe' };
  } else if (doneToday && proLeft >= 25) {
    priority = { kind: 'fuel', text: `Workout logged today — ${proLeft}g protein left to fuel recovery.`, cta: 'Log Fuel', action: 'nav:meals' };
  } else if (readyUpCount > 0 && !doneToday) {
    priority = { kind: 'workout', text: `${readyUpCount} lift${readyUpCount > 1 ? 's are' : ' is'} ready to bump weight or reps today.`, cta: 'Open Workout', action: 'nav:workout' };
  } else if (quickWin) {
    priority = { kind: 'task', text: `Smallest next win: "${quickWin.title}" (~${quickWin.minutes || 5}m).`, cta: 'Start Sprint', action: `task:${quickWin.id}` };
  }

  return {
    work: { nextShift, hoursToShift, isPreShiftWindow, leaveTime },
    cycle: { phase, suggestedMode },
    recovery: { sleepLow, lowEnergy, deloadActive },
    meals: { calPct, proLeft, calLeft, medFuelRisk },
    workout: { setsDone, setsTotal, doneToday, readyUpCount },
    school: { openCount: openAssigns.length, overdueCount, urgentAssign },
    focus: { todayMins: todayFocusMins, sprints: todaySprints.length },
    tasks: { openCount: openTasks.length, quickWin },
    priority
  };
}

function executeBrainAction(action) {
  if (!action) return;
  if (action === 'home:schedule') { state.homeSub = 'schedule'; navigate('home'); }
  else if (action === 'nav:meals') { navigate('meals'); }
  else if (action === 'nav:workout') { navigate('workout'); }
  else if (action === 'meals:safe') { state.fuelFilter = 'safe'; state.mealsSub = 'diary'; navigate('meals'); }
  else if (action.startsWith('assign:')) {
    const a = (state.assignments || []).find(x => x.id === action.slice(7));
    if (a) {
      pauseTimer(); state.timer.boundTaskId = ''; state.timer.boundAssignId = a.id;
      state.timer.label = a.title; state.timer.workMins = 15; state.timer.mode = 'work'; state.timer.secondsLeft = 15 * 60;
      state.focusSub = 'focus'; saveState(); navigate('focus');
    }
  } else if (action.startsWith('task:')) {
    const t = (state.tasks || []).find(x => x.id === action.slice(5));
    if (t) {
      state.focusSub = 'focus'; startFocusPreset(Math.min(25, Math.max(5, t.minutes || 10)), 3, t.title);
      state.timer.boundTaskId = t.id; state.timer.boundAssignId = ''; saveState(); navigate('focus');
    }
  }
}

function buildSmartCoachReply(text) {
  const q = (text || '').toLowerCase();
  if (/plan my day|what should i do|status|check.?in|brain|overview|priorit/.test(q)) {
    const b = getBrainContext();
    const lines = [];
    if (b.work.isPreShiftWindow) lines.push(`Shift in ${b.work.hoursToShift}h (leave by ${b.work.leaveTime}).`);
    if (b.school.urgentAssign) lines.push(`School: "${b.school.urgentAssign.title}" due in ${b.school.urgentAssign.dueDays}d.`);
    lines.push(`Fuel: ${b.meals.calPct}% kcal (${b.meals.proLeft}g P left).`);
    lines.push(`Workout: ${b.workout.doneToday ? 'Done today' : `${b.workout.setsDone}/${b.workout.setsTotal} sets`}${b.workout.readyUpCount ? ` · ${b.workout.readyUpCount} ready to bump` : ''}.`);
    lines.push(`Cycle: ${b.cycle.phase} · Recovery: ${b.recovery.sleepLow || b.recovery.lowEnergy ? 'Gentle' : 'Ready'}.`);
    if (b.priority) lines.push(`Best next move: ${b.priority.text}`);
    return lines.join(' ');
  }
  const totals = getMealsTotals();
  const calLeft = Math.max(0, (Number(state.calorieGoal) || 2450) - totals.cal);
  const proLeft = Math.max(0, (Number(state.proteinGoal) || 135) - totals.protein);
  const openTasks = state.tasks.filter(t => !t.done);
  const nextDue = state.assignments.filter(a => a.status !== 'Submitted').slice().sort((a, b) => (a.dueDays || 0) - (b.dueDays || 0))[0];
  const wkSets = state.currentWorkout.reduce((s, ex) => s + ensureCheckoffs(ex).filter(Boolean).length, 0);
  const wkTotal = state.currentWorkout.reduce((s, ex) => s + ensureCheckoffs(ex).length, 0);
  const nd = (state.ndProfiles || []).map(k => ND_PROFILES[k]?.label || k).join(', ');

  if (/paraly|stuck|overwhelm|tiny|freeze/.test(q)) {
    const pick = openTasks[0];
    return {
      text: pick
        ? `Zero guilt—let's shrink the activation bar. Your easiest first step is **${pick.title}** for just 5 minutes (no pressure to finish).`
        : `Zero guilt—drink a sip of water and open one tab you need. Even a 2-minute start counts.`,
      action: { label: 'Start 10-Min Focus', nav: 'focus' }
    };
  }
  if (/school|due|assign|exam|study/.test(q)) {
    return {
      text: nextDue
        ? `Closest deadline: **${nextDue.title}** (due in ${nextDue.dueDays}d, ${nextDue.progress || 0}% done). Break it into 4 bite-sized steps or sprint on it now.`
        : `Nothing urgent due right now! Enjoy the breathing room.`,
      action: { label: 'Open School', nav: 'school' }
    };
  }
  if (/food|eat|fuel|protein|calor|meal|snack|hungry/.test(q)) {
    return {
      text: `You have **${calLeft} kcal** and **${proLeft}g protein** left today. A quick low-friction, no-cook option (like Greek yogurt + pecans or PB toast) keeps your ${escapeHtml(getGoalSpec().label)} target effortless.`,
      action: { label: 'Open Fuel & Meals', nav: 'meals' }
    };
  }
  if (/workout|gym|lift|train|exercise|warm/.test(q)) {
    return {
      text: `Today's **${getGoalSpec().label}** session is at **${wkSets}/${wkTotal} sets**. If energy is low, tap **Adjust → 5-Min**—showing up counts.`,
      action: { label: 'Open Workouts', nav: 'workout' }
    };
  }
  const fallback = generateCoachReply(text);
  return {
    text: `${fallback}${nd ? `

*(Tailored for: ${nd})*` : ''}`,
    action: { label: 'Open Focus Timer', nav: 'focus' }
  };
}

function sendCoachPrompt(text) {
  const clean = (text || '').trim(); if (!clean) return;
  state.coachMessages.push({ role: 'user', text: clean });
  const reply = buildSmartCoachReply(clean);
  state.coachMessages.push({ role: 'assistant', text: reply.text, action: reply.action });
  saveState();
  if (state.activeTab === 'you' && state.youSub === 'coach') render();
}

/* ========================================================================
   MAIN RENDER
   ======================================================================== */
function render() {
  applyThemeAndMotion();
  updateGlobalCounters();
  destroyCharts();

  document.querySelectorAll('[data-nav]').forEach(btn => {
    const active = btn.dataset.nav === state.activeTab;
    if (btn.classList.contains('tab-btn')) btn.classList.toggle('active', active);
    else {
      btn.classList.toggle('text-accent', active);
      btn.classList.toggle('bg-accent-soft', active);
      btn.classList.toggle('text-muted', !active);
    }
  });

  const main = document.getElementById('app-main');
  switch (state.activeTab) {
    case 'home': main.innerHTML = viewHome(); bindHome(); break;
    case 'today': state.activeTab = 'home'; main.innerHTML = viewHome(); bindHome(); break;
    case 'focus': main.innerHTML = viewFocus(); bindFocus(); break;
    case 'workout': main.innerHTML = viewWorkout(); bindWorkout(); break;
    case 'meals': main.innerHTML = viewMeals(); bindMeals(); break;
    case 'school': main.innerHTML = viewSchool(); bindSchool(); break;
    case 'you': main.innerHTML = viewYou(); bindYou(); break;
    default: state.activeTab = 'home'; main.innerHTML = viewHome(); bindHome(); break;
  }
  if (window.lucide?.createIcons) window.lucide.createIcons();
}

/* -------------------------------- HOME -------------------------------- */
function viewHome() {
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const em = getEnergyMeta(state.energy);
  const sm = SUPPORT_MODES[state.supportMode] || SUPPORT_MODES.standard;
  const nudge = getAssistantNudge();
  const ta = getTimeAnchorInfo();
  const lt = calcLeaveTimes();
  const hc = state.homeCards || DEFAULT_STATE.homeCards;
  const openTasks = state.tasks.filter(t => !t.done);
  const doneTasksCount = state.tasks.filter(t => t.done).length;
  const taskLimit = state.supportMode === 'survival' ? 1 : state.supportMode === 'gentle' ? 2 : 3;
  const urgentFirst = [...openTasks].sort((a, b) => (b.priority === 'urgent' ? 1 : 0) - (a.priority === 'urgent' ? 1 : 0)).slice(0, taskLimit);
  const mealTotals = getMealsTotals();
  const spread = computeStudySpread();
  const wkDone = state.currentWorkout.filter(ex => ensureCheckoffs(ex).every(Boolean)).length;
  const waterGoal = getHydrationTargetCups();
  const waterPct = Math.min(100, Math.round((state.hydration / waterGoal) * 100));
  const bc = state.bodyCheck;
  const bcDone = Object.values(bc).filter(Boolean).length;
  const showWrap = hc.wrap && (h >= 19 || state.forceShowWrap);

  const hsub = state.homeSub || 'overview';
  const subBar = `
    <div class="flex items-center justify-between gap-3 flex-wrap">
      ${subTabs([['overview', 'Overview'], ['tasks', `Tasks (${openTasks.length})`], ['routines', 'Routines'], ['schedule', 'Schedule'], ['dump', 'Brain Dump']], hsub, 'data-home-sub')}
    </div>`;

  if (hsub !== 'overview') {
    const subContent = hsub === 'tasks' ? renderTodayTasks() : hsub === 'routines' ? renderTodayRoutines() : hsub === 'schedule' ? renderTodaySchedule() : renderTodayDump();
    const glanceTotals = getMealsTotals();
    const glanceTargets = getMacroTargets();
    const glanceProLeft = Math.max(0, glanceTargets.protein - glanceTotals.protein);
    const glanceSetsTotal = (state.currentWorkout || []).reduce((s, ex) => s + ensureCheckoffs(ex).length, 0);
    const glanceSetsDone = (state.currentWorkout || []).reduce((s, ex) => s + ensureCheckoffs(ex).filter(Boolean).length, 0);
    const glanceShift = typeof getNextWorkShift === 'function' ? getNextWorkShift() : null;
    const glanceLeave = glanceShift ? `${DOW_SHORT[glanceShift.day]} ${fmt12h(glanceShift.start)}` : `Leave ${calcLeaveTimes().leave}`;
    const glanceStrip = `
      <div class="grid grid-cols-3 gap-2">
        <button type="button" data-glance-nav="schedule" class="card px-3 py-2 text-left hover:opacity-90 transition min-w-0">
          <div class="text-[10px] font-semibold uppercase text-muted truncate">${glanceShift ? 'Next Shift' : 'Leave Time'}</div>
          <div class="text-xs font-bold truncate mt-0.5">${escapeHtml(glanceLeave)}</div>
        </button>
        <button type="button" data-glance-nav="meals" class="card px-3 py-2 text-left hover:opacity-90 transition min-w-0">
          <div class="text-[10px] font-semibold uppercase text-muted truncate">Protein Left</div>
          <div class="text-xs font-bold truncate mt-0.5">${glanceProLeft === 0 ? 'Goal hit ✓' : `${glanceProLeft}g P`}</div>
        </button>
        <button type="button" data-glance-nav="workout" class="card px-3 py-2 text-left hover:opacity-90 transition min-w-0">
          <div class="text-[10px] font-semibold uppercase text-muted truncate">Workout</div>
          <div class="text-xs font-bold truncate mt-0.5 tabular-nums">${glanceSetsDone}/${glanceSetsTotal} sets</div>
        </button>
      </div>`;
    const brain = getBrainContext();
    const brainBar = brain.priority ? `
      <div class="card px-3.5 py-2.5 flex items-center justify-between gap-2 border-l-4 ${brain.priority.kind === 'shift' || brain.priority.kind === 'fuel' ? 'border-l-warm-500' : brain.priority.kind === 'school' ? 'border-l-terra-500' : 'border-l-accent'}">
        <div class="text-xs text-muted min-w-0 truncate"><strong class="text-slate-800 dark:text-slate-100">Brain:</strong> ${escapeHtml(brain.priority.text)}</div>
        <button type="button" data-brain-action="${escapeHtml(brain.priority.action)}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent shrink-0">${escapeHtml(brain.priority.cta)}</button>
      </div>` : '';
    return `<div class="space-y-4">${glanceStrip}${brainBar}${subBar}${subContent}</div>`;
  }

  return `
    <div class="space-y-4">
      ${subBar}
      <!-- #4 Live Mini-Timer Pill (only shown when Focus timer is running or paused mid-sprint) -->
      ${(state.timer.running || state.timer.secondsLeft < (state.timer.mode === 'work' ? state.timer.workMins : state.timer.breakMins) * 60) ? `
        <div class="card px-4 py-2.5 flex items-center justify-between gap-3 border-l-4 border-l-sage-500">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-2 h-2 rounded-full ${state.timer.running ? 'bg-sage-500 animate-pulse' : 'bg-warm-500'} shrink-0"></span>
            <span class="text-xs font-semibold truncate">${escapeHtml(state.timer.label)}</span>
            <span id="home-mini-timer" class="text-xs font-bold tabular-nums text-accent shrink-0">${formatTime(state.timer.secondsLeft)}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button id="home-mini-toggle" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent">${state.timer.running ? 'Pause' : 'Resume'}</button>
            <button data-goto="focus" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold surface-muted">Open</button>
          </div>
        </div>
      ` : ''}

      <!-- #1 Compact Greeting + Support Mode + Energy Bar + #11 Customize toggle -->
      <section class="card p-4 sm:p-5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 text-xs text-muted mb-0.5">
              <span>${new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
              <span>·</span>
              <span class="font-semibold text-accent">${sm.label}</span>
              <span>·</span>
              <span>${state.momentumXP} XP</span>
            </div>
            <h2 class="text-xl sm:text-2xl font-bold tracking-tight">${greet}, ${escapeHtml(state.user.name)}.</h2>
          </div>
          <button id="toggle-home-customize" class="p-2 rounded-xl surface-muted hover:opacity-80 shrink-0" title="Customize Home cards" aria-label="Customize Home cards">
            <i data-lucide="sliders-horizontal" class="w-4 h-4"></i>
          </button>
        </div>

        <!-- #11 Inline Show/Hide Customizer -->
        ${state.homeCustomizeOpen ? `
          <div class="mt-3 p-3.5 rounded-xl surface-muted border border-theme">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-muted">Show or hide Home cards</span>
              <button id="toggle-wrap-preview" class="text-[11px] font-semibold text-accent hover:underline">${state.forceShowWrap ? 'Hide evening wrap' : 'Preview evening wrap'}</button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${[
                ['timeAnchor', 'Time Anchor'],
                ['hardStop', 'Next Hard Stop'],
                ['mood', 'Mood Check'],
                ['bodyBasics', 'Body Basics'],
                ['launchers', 'Quick Launchers'],
                ['anchor', 'Anchor Habit'],
                ['wrap', 'Evening Wrap'],
                ['hydration', 'Hydration'],
                ['glance', 'Today at a Glance']
              ].map(([k, lbl]) => `
                <button data-home-card-toggle="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${hc[k] ? 'bg-accent text-white border-transparent' : 'border-theme bg-white/60 dark:bg-slate-800/60 text-muted'}">${hc[k] ? '✓ ' : ''}${lbl}</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Compact single-row Support Mode + Energy bar -->
        <div class="mt-3.5 pt-3.5 border-t border-theme flex flex-col lg:flex-row lg:items-center gap-3">
          <div class="flex-1 flex flex-wrap items-center gap-1.5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted mr-1">Mode</span>
            ${Object.entries(SUPPORT_MODES).map(([k, v]) => `
              <button data-support-mode="${k}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${state.supportMode === k ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted hover:opacity-85'}">${v.label}</button>
            `).join('')}
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted mr-1">Energy</span>
            ${[1, 2, 3, 4, 5].map(n => `
              <button data-energy="${n}" class="w-8 h-8 rounded-lg text-xs font-bold border transition ${state.energy === n ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted hover:opacity-85'}">${n}</button>
            `).join('')}
            <span class="hidden sm:inline text-[11px] font-semibold px-2 py-0.5 rounded-full ${em.color} ml-1">${em.label}</span>
          </div>
        </div>

        <!-- #6 Quick Mood / Overwhelm Check-In -->
        ${hc.mood ? `
          <div class="mt-3 pt-3 border-t border-theme flex flex-wrap items-center gap-1.5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted mr-1">Mood</span>
            ${MOODS.map(([k, lbl]) => `
              <button data-mood="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${state.mood === k ? 'bg-plum-500 text-white border-plum-500' : 'border-theme surface-muted hover:opacity-85'}">${lbl}</button>
            `).join('')}
          </div>
        ` : ''}
      </section>

      <!-- Smart Assistant Next-Step Nudge -->
      <section class="card px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 border-l-4 border-l-calm-500">
        <div class="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
          <i data-lucide="${nudge.icon}" class="w-4 h-4"></i>
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-[11px] font-bold uppercase tracking-wider text-accent">${nudge.title}</div>
          <p class="text-sm leading-snug">${escapeHtml(nudge.text)}</p>
        </div>
        <button data-nudge-action="${nudge.action}" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent text-white shrink-0 self-start sm:self-center">${nudge.cta}</button>
      </section>

      <!-- Compact Collapsible Goal Playbook (Best Ways to Hit Every Goal) -->
      ${(() => {
        const pb = computeGoalPlaybook();
        return `<details class="card" id="home-goal-playbook">
          <summary class="px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer list-none select-none">
            <div class="flex items-center gap-2 min-w-0">
              <i data-lucide="target" class="w-4 h-4 text-accent shrink-0"></i>
              <span class="text-xs font-bold truncate">Goal Playbook</span>
              <span class="text-[11px] text-muted truncate">· ${pb.length} active · best science-backed next moves</span>
            </div>
            <span class="text-[11px] font-semibold text-accent shrink-0">View ▾</span>
          </summary>
          <div class="px-4 pb-3.5 pt-2 border-t border-theme space-y-2.5">
            <div class="space-y-2">
              ${pb.map(p => `
                <div class="p-2.5 rounded-xl surface-muted space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <span class="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-accent-soft text-accent shrink-0">${escapeHtml(p.badge)}</span>
                      <span class="text-xs font-bold truncate">${escapeHtml(p.title)}</span>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      ${p.actionNav ? `<button type="button" data-goto="${p.actionNav}" class="text-[11px] font-semibold text-accent hover:underline">${escapeHtml(p.actionLabel)} →</button>` : ''}
                      ${p.kind === 'custom' ? `<button type="button" data-goal-add-task="${escapeHtml(p.id)}" class="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-accent text-white">+ Task</button><button type="button" data-del-goal="${escapeHtml(p.id)}" class="text-muted hover:text-terra-500" title="Remove goal"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>` : ''}
                    </div>
                  </div>
                  <p class="text-[11px] text-muted leading-snug">${escapeHtml(p.bestWay)}</p>
                </div>`).join('')}
            </div>
            <form id="add-user-goal-form" class="flex flex-wrap sm:flex-nowrap gap-1.5 pt-1 border-t border-theme">
              <input id="ug-title" type="text" placeholder="Enter any goal (e.g. Run a 5K, Save $500, Read 20m/day)..." class="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg text-xs" required />
              <input id="ug-target" type="text" placeholder="Target / deadline (opt.)" class="w-full sm:w-36 px-2.5 py-1.5 rounded-lg text-xs" />
              <button type="submit" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white shrink-0">+ Add Goal</button>
            </form>
          </div>
        </details>`;
      })()}

      <!-- Consolidated Time Anchor & Next Hard Stop -->
      ${(hc.timeAnchor || hc.hardStop) ? `
        <section class="card p-3.5 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] grid grid-cols-1 ${hc.timeAnchor && hc.hardStop ? 'md:grid-cols-2' : ''} gap-3">
          ${hc.timeAnchor ? `
            <div class="flex items-center justify-between gap-3">
              <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Time Anchor · ${ta.block}</div>
                <div class="text-base font-bold tabular-nums leading-tight mt-0.5">${ta.timeStr} <span class="text-xs font-medium text-muted">(${ta.leftStr})</span></div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-[10px] font-semibold text-muted uppercase">Leave By</div>
                <button data-go-sched="1" class="text-xs font-bold text-accent hover:underline">${lt.leave}</button>
              </div>
            </div>
          ` : ''}
          ${hc.hardStop ? `
            <div class="${hc.timeAnchor ? 'pt-2.5 md:pt-0 md:pl-3' : ''} space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Next Hard Stop</div>
                  <input id="hs-title" type="text" value="${escapeHtml(state.hardStop.title)}" placeholder="e.g. Leave for class / shift / appointment" class="w-full text-sm font-semibold bg-transparent border-0 p-0 focus:ring-0 focus:shadow-none" aria-label="Next hard stop title" />
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <input id="hs-time" type="time" value="${escapeHtml(state.hardStop.time)}" class="px-2 py-1 rounded-lg text-xs font-semibold" aria-label="Next hard stop time" />
                  <span id="hs-cd" class="text-[11px] font-bold px-2 py-1 rounded-full bg-warm-500/15 text-warm-600 dark:text-amber-300 whitespace-nowrap">${getHardStopCountdown()}</span>
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-theme text-[11px] text-muted">
                <input id="hs-note" type="text" value="${escapeHtml(state.hardStop.note || '')}" placeholder="Prep note or location..." class="flex-1 min-w-[120px] text-[11px] bg-transparent border-0 p-0 focus:ring-0 focus:shadow-none" aria-label="Next hard stop note" />
                <div class="flex items-center gap-1 shrink-0">
                  <select id="hs-buffer" class="px-1.5 py-0.5 rounded-md text-[11px] font-semibold" title="Wrap-up buffer">
                    ${[5, 10, 15, 20, 30].map(m => `<option value="${m}" ${(Number(state.hardStop.bufferMins) || 15) === m ? 'selected' : ''}>${m}m</option>`).join('')}
                  </select>
                  <span id="hs-wrap-time" class="font-semibold text-accent">${(() => {
                    const [hh, mm] = (state.hardStop.time || '16:00').split(':').map(Number);
                    const buf = Number(state.hardStop.bufferMins) || 15;
                    const tot = ((hh || 0) * 60 + (mm || 0) - buf + 1440) % 1440;
                    const wh = Math.floor(tot / 60), wm = tot % 60;
                    return `Wrap by ${fmt12h(String(wh).padStart(2,'0') + ':' + String(wm).padStart(2,'0'))}`;
                  })()}</span>
                </div>
              </div>
            </div>
          ` : ''}
        </section>
      ` : ''}

      <!-- Consolidated Daily Foundations (Body Basics + Pinned Anchor Habit) -->
      ${(hc.bodyBasics || hc.anchor) ? `
        <section class="card p-3.5 space-y-2.5">
          ${hc.bodyBasics ? `
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <span class="text-[10px] font-bold text-muted uppercase tracking-wider">Body Basics <span class="font-normal normal-case">(auto-syncs)</span></span>
                <span class="text-[11px] font-semibold text-sage-600 dark:text-emerald-300">${bcDone}/5</span>
              </div>
              <div class="grid grid-cols-5 gap-1.5">
                ${[['water', 'Water', 'droplets'], ['fed', 'Fed', 'utensils'], ['meds', 'Meds', 'pill'], ['moved', 'Moved', 'footprints'], ['rested', 'Rested', 'moon']].map(([k, lbl, ic]) => `
                  <button data-body-check="${k}" class="py-1.5 px-1 rounded-lg text-[11px] font-semibold border flex items-center justify-center gap-1 transition ${bc[k] ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted hover:opacity-85'}">
                    <i data-lucide="${ic}" class="w-3 h-3 shrink-0"></i><span class="truncate">${lbl}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          ${hc.anchor ? `
            <div class="${hc.bodyBasics ? 'pt-2.5 border-t border-theme' : ''} flex items-center gap-2.5">
              <button id="anchor-done-btn" class="w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${state.anchorHabit.done ? 'bg-sage-500 border-sage-500 text-white' : 'border-calm-500/50 hover:bg-calm-500/10'}" aria-label="Toggle anchor habit">
                ${state.anchorHabit.done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
              </button>
              <div class="flex-1 min-w-0">
                <div class="text-[10px] font-bold uppercase tracking-wider text-muted">Daily Anchor Habit <span class="font-normal normal-case">(pinned · tap to edit)</span></div>
                <input id="anchor-text" type="text" value="${escapeHtml(state.anchorHabit.text)}" class="w-full text-sm font-medium bg-transparent border-0 p-0 focus:ring-0 focus:shadow-none ${state.anchorHabit.done ? 'line-through text-muted' : ''}" aria-label="Anchor habit text" />
              </div>
            </div>
          ` : ''}
        </section>
      ` : ''}

      <!-- Compact Single-Card Quick Launchers -->
      ${hc.launchers ? `
        <section class="card p-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <button data-quick="pick" class="px-2.5 py-2 rounded-xl surface-muted hover:opacity-90 transition flex items-center gap-2 text-left">
            <i data-lucide="shuffle" class="w-3.5 h-3.5 text-calm-600 dark:text-sky-300 shrink-0"></i>
            <span class="text-xs font-semibold truncate">Pick For Me</span>
          </button>
          <button data-quick="stuck" class="px-2.5 py-2 rounded-xl surface-muted hover:opacity-90 transition flex items-center gap-2 text-left">
            <i data-lucide="life-buoy" class="w-3.5 h-3.5 text-warm-600 dark:text-amber-300 shrink-0"></i>
            <span class="text-xs font-semibold truncate">I'm Stuck</span>
          </button>
          <button data-quick="dump" class="px-2.5 py-2 rounded-xl surface-muted hover:opacity-90 transition flex items-center gap-2 text-left">
            <i data-lucide="inbox" class="w-3.5 h-3.5 text-plum-600 dark:text-purple-300 shrink-0"></i>
            <span class="text-xs font-semibold truncate">Brain Dump</span>
          </button>
          <button data-quick="reset" class="px-2.5 py-2 rounded-xl surface-muted hover:opacity-90 transition flex items-center gap-2 text-left">
            <i data-lucide="wind" class="w-3.5 h-3.5 text-sage-600 dark:text-emerald-300 shrink-0"></i>
            <span class="text-xs font-semibold truncate">Sensory Reset</span>
          </button>
        </section>
      ` : ''}

      <!-- Main Grid: Urgent & Right Now (#2 Quick Add + #3 Undo) + Hydration & Glance -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section class="card p-4 sm:p-5 lg:col-span-2">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-base font-bold">${state.supportMode === 'survival' ? 'Just 1 Thing Today' : 'Urgent & Right Now'}</h3>
              <p class="text-xs text-muted">${doneTasksCount} done · ${openTasks.length} remaining</p>
            </div>
            <button data-home-sub-jump="tasks" class="text-xs font-semibold text-accent hover:underline">See all</button>
          </div>
          <!-- #2 Inline Quick-Add Task -->
          <form id="home-quick-add" class="flex gap-2 mb-3">
            <input id="home-qa-input" type="text" placeholder="Quick-add task or stray thought..." class="flex-1 px-3 py-2 rounded-xl text-sm" required />
            <button type="submit" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent text-white shrink-0">+ Add</button>
          </form>
          ${urgentFirst.length === 0 ? `<div class="p-5 text-center rounded-xl surface-muted text-sm font-medium">Everything checked off — take a breather!</div>` : `
            <div class="space-y-2">
              ${urgentFirst.map(t => `
                <div class="flex items-center gap-3 p-3 rounded-xl border border-theme">
                  <button data-toggle-task="${t.id}" class="w-5 h-5 rounded-md border-2 border-calm-500/60 flex items-center justify-center shrink-0 hover:bg-calm-500/10" aria-label="Complete task"></button>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      ${t.priority === 'urgent' ? `<span class="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-terra-500/15 text-terra-600">Urgent</span>` : ''}
                      <span class="text-sm font-medium truncate">${escapeHtml(t.title)}</span>
                    </div>
                    <div class="text-xs text-muted mt-0.5">~${t.minutes} min · Energy ${t.energy}/3</div>
                  </div>
                  <button data-focus-task="${t.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-accent-soft text-accent shrink-0">Focus</button>
                </div>`).join('')}
            </div>`}
        </section>

        ${(hc.hydration || hc.glance) ? `
          <section class="card p-4 space-y-3 self-start">
            ${hc.hydration ? `
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <div class="flex items-center gap-1.5"><i data-lucide="droplets" class="w-3.5 h-3.5 text-calm-500"></i><h3 class="text-xs font-bold uppercase tracking-wider text-muted">Hydration</h3></div>
                  <span class="text-xs font-semibold tabular-nums">${state.hydration}/${waterGoal} cups</span>
                </div>
                <div class="progress-bar-track h-2 mb-2"><div class="h-full bg-accent rounded-full transition-all" style="width:${waterPct}%"></div></div>
                <div class="flex gap-1.5">
                  <button id="home-w-minus" class="flex-1 py-1 rounded-lg text-xs font-semibold surface-muted">−1</button>
                  <button id="home-w-plus" class="flex-[2] py-1 rounded-lg text-xs font-semibold bg-accent text-white">+1 Cup</button>
                </div>
              </div>
            ` : ''}
            ${hc.glance ? `
              <div class="${hc.hydration ? 'pt-3 border-t border-theme' : ''} space-y-2">
                <h3 class="text-xs font-bold uppercase tracking-wider text-muted">Today at a Glance</h3>
                <button data-goto="workout" class="w-full flex items-center justify-between text-xs hover:opacity-80"><span class="flex items-center gap-1.5 text-muted"><i data-lucide="dumbbell" class="w-3.5 h-3.5 text-sage-500"></i>Workout</span><span class="font-semibold">${wkDone}/${state.currentWorkout.length} done</span></button>
                <button data-goto="meals" class="w-full flex items-center justify-between text-xs hover:opacity-80"><span class="flex items-center gap-1.5 text-muted"><i data-lucide="utensils" class="w-3.5 h-3.5 text-warm-500"></i>Fuel</span><span class="font-semibold">${mealTotals.protein}g protein</span></button>
                <button data-goto="school" class="w-full flex items-center justify-between text-xs hover:opacity-80"><span class="flex items-center gap-1.5 text-muted"><i data-lucide="graduation-cap" class="w-3.5 h-3.5 text-plum-500"></i>School</span><span class="font-semibold">${spread[0].mins} min</span></button>
              </div>
            ` : ''}
          </section>
        ` : ''}
      </div>

      <!-- #9 End-of-Day "Good Enough" Wrap -->
      ${showWrap ? `
        <section class="card p-5 border-l-4 border-l-plum-500">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-sm font-bold flex items-center gap-2"><i data-lucide="moon" class="w-4 h-4 text-plum-500"></i>Good Enough Evening Wrap</h3>
            <span class="text-[11px] text-muted">Everything small counted today</span>
          </div>
          <ul class="text-sm text-muted space-y-1">
            <li>• <strong class="text-slate-800 dark:text-slate-100">${doneTasksCount}</strong> task(s) moved off your plate & <strong class="text-slate-800 dark:text-slate-100">${state.focusHistory.length}</strong> focus sprint(s) logged.</li>
            <li>• <strong class="text-slate-800 dark:text-slate-100">${bcDone}/5</strong> body basics cared for · <strong class="text-slate-800 dark:text-slate-100">${state.hydration}</strong> cup(s) of water · <strong class="text-slate-800 dark:text-slate-100">${mealTotals.protein}g</strong> protein.</li>
            <li>• Tomorrow can hold whatever is left — give yourself permission to clock out.</li>
          </ul>
        </section>
      ` : ''}
    </div>`;
}

function bindHome() {
  document.querySelectorAll('[data-brain-action]').forEach(b => b.addEventListener('click', () => executeBrainAction(b.dataset.brainAction)));
  document.querySelectorAll('[data-glance-nav]').forEach(b => b.addEventListener('click', () => {
    const dest = b.dataset.glanceNav;
    if (dest === 'schedule') { state.homeSub = 'schedule'; saveState(); render(); }
    else navigate(dest);
  }));
  document.querySelectorAll('[data-home-sub]').forEach(b => b.addEventListener('click', () => {
    state.homeSub = b.dataset.homeSub; saveState(); render();
  }));
  document.querySelectorAll('[data-home-sub-jump]').forEach(b => b.addEventListener('click', () => {
    state.homeSub = b.dataset.homeSubJump; saveState(); render();
  }));
  if (state.homeSub && state.homeSub !== 'overview') {
    bindToday();
    return;
  }
  document.getElementById('add-user-goal-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const titleEl = document.getElementById('ug-title');
    const targetEl = document.getElementById('ug-target');
    const title = (titleEl?.value || '').trim();
    if (!title) return;
    if (!Array.isArray(state.userGoals)) state.userGoals = [];
    state.userGoals.unshift({ id: uid(), title, target: (targetEl?.value || '').trim(), createdAt: todayIso() });
    saveState(); render();
    const det = document.getElementById('home-goal-playbook');
    if (det) det.open = true;
    showToast('Goal added with science-backed action plan!');
  });
  document.querySelectorAll('[data-del-goal]').forEach(b => b.addEventListener('click', () => {
    state.userGoals = (state.userGoals || []).filter(g => g.id !== b.dataset.delGoal);
    saveState(); render();
    const det = document.getElementById('home-goal-playbook');
    if (det) det.open = true;
    showToast('Goal removed.');
  }));
  document.querySelectorAll('[data-goal-add-task]').forEach(b => b.addEventListener('click', () => {
    const g = (state.userGoals || []).find(x => x.id === b.dataset.goalAddTask);
    if (!g) return;
    const strat = buildCustomGoalStrategy(g);
    state.tasks.unshift({ id: uid(), title: strat.taskText, priority: 'medium', minutes: 15, energy: 1, done: false, steps: [] });
    saveState(); render();
    showToast('Starter step added to Today Tasks!');
  }));
  document.getElementById('toggle-home-customize')?.addEventListener('click', () => {
    state.homeCustomizeOpen = !state.homeCustomizeOpen; saveState(); render();
  });
  document.getElementById('toggle-wrap-preview')?.addEventListener('click', () => {
    state.forceShowWrap = !state.forceShowWrap; saveState(); render();
  });
  document.querySelectorAll('[data-home-card-toggle]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.homeCardToggle;
    state.homeCards[k] = !state.homeCards[k];
    saveState(); render();
  }));
  document.getElementById('home-mini-toggle')?.addEventListener('click', () => {
    if (state.timer.running) pauseTimer(); else startTimerTick();
    render();
  });
  document.querySelectorAll('[data-support-mode]').forEach(b => b.addEventListener('click', () => {
    state.supportMode = b.dataset.supportMode;
    if (state.supportMode === 'survival') state.filterByEnergy = true;
    saveState(); render(); showToast(`Switched to ${SUPPORT_MODES[state.supportMode].label} mode.`);
  }));
  document.querySelectorAll('[data-energy]').forEach(b => b.addEventListener('click', () => { state.energy = Number(b.dataset.energy); saveState(); render(); }));
  document.querySelectorAll('[data-mood]').forEach(b => b.addEventListener('click', () => { state.mood = b.dataset.mood; saveState(); render(); }));
  document.querySelectorAll('[data-body-check]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.bodyCheck;
    const nextVal = !state.bodyCheck[k];
    state.bodyCheck[k] = nextVal;
    // #8 Auto-sync with logs
    if (k === 'water') {
      if (nextVal && state.hydration === 0) state.hydration = 1;
      else if (nextVal) state.hydration = Math.min(20, state.hydration + 1);
    }
    if (k === 'meds') state.user.medCheck = nextVal ? 'Taken' : 'Not logged today';
    if (k === 'fed' && nextVal && state.meals.length === 0) {
      showToast('Fed checked! Tap Fuel & Meals to log details if you want.');
    } else if (nextVal) {
      addXP(3, `Body check: ${k}`);
    } else saveState();
    render();
  }));
  document.getElementById('hs-title')?.addEventListener('change', e => { state.hardStop.title = e.target.value.trim() || 'Next commitment'; saveState(); });
  document.getElementById('hs-time')?.addEventListener('input', e => {
    state.hardStop.time = e.target.value || '16:00'; saveState();
    const cd = document.getElementById('hs-cd'); if (cd) cd.textContent = getHardStopCountdown();
    const wt = document.getElementById('hs-wrap-time');
    if (wt) {
      const [hh, mm] = state.hardStop.time.split(':').map(Number);
      const buf = Number(state.hardStop.bufferMins) || 15;
      const tot = ((hh || 0) * 60 + (mm || 0) - buf + 1440) % 1440;
      wt.textContent = `Wrap by ${fmt12h(String(Math.floor(tot / 60)).padStart(2,'0') + ':' + String(tot % 60).padStart(2,'0'))}`;
    }
  });
  document.getElementById('hs-note')?.addEventListener('change', e => { state.hardStop.note = e.target.value.trim(); saveState(); });
  document.getElementById('hs-buffer')?.addEventListener('change', e => { state.hardStop.bufferMins = Number(e.target.value) || 15; saveState(); render(); });
  document.getElementById('anchor-done-btn')?.addEventListener('click', () => {
    state.anchorHabit.done = !state.anchorHabit.done;
    if (state.anchorHabit.done) addXP(5, 'Anchor habit done!'); else saveState();
    render();
  });
  document.getElementById('anchor-text')?.addEventListener('change', e => { state.anchorHabit.text = e.target.value.trim() || 'Anchor habit'; saveState(); });
  document.getElementById('home-quick-add')?.addEventListener('submit', e => {
    e.preventDefault();
    const inp = document.getElementById('home-qa-input');
    const title = inp.value.trim(); if (!title) return;
    state.tasks.unshift({ id: 't-' + Date.now(), title, priority: 'medium', minutes: 15, energy: 1, done: false, steps: [] });
    inp.value = ''; saveState(); showToast('Added to Tasks!'); render();
  });
  document.querySelectorAll('[data-go-sched]').forEach(b => b.addEventListener('click', () => { state.homeSub = 'schedule'; navigate('home'); }));
  document.querySelectorAll('[data-nudge-action]').forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.nudgeAction;
    if (act === 'add_water') { state.hydration++; state.bodyCheck.water = true; addXP(5, 'Hydration logged'); render(); }
    else if (act === 'go_meals') { state.mealsSub = 'recipes'; navigate('meals'); }
    else if (act === 'go_reset') { state.focusSub = 'reset'; navigate('focus'); }
    else if (act === 'sprint_school') { startFocusPreset(15, 3, 'School Spread Sprint'); state.focusSub = 'focus'; navigate('focus'); }
    else if (act === 'focus_urgent') { const u = state.tasks.find(t => !t.done && t.priority === 'urgent'); if (u) { startFocusPreset(Math.min(25, u.minutes || 15), 5, u.title); state.focusSub = 'focus'; navigate('focus'); } }
    else if (act === 'pick_one') openPickForMe();
    else if (act === 'body_focus') showToast('Check the 5 body basics below.');
  }));
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.goto)));
  document.querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', () => {
    const q = b.dataset.quick;
    if (q === 'pick') openPickForMe();
    if (q === 'stuck') openStuckModal();
    if (q === 'dump') { state.homeSub = 'dump'; navigate('home'); }
    if (q === 'reset') { state.focusSub = 'reset'; navigate('focus'); }
  }));
  document.querySelectorAll('[data-toggle-task]').forEach(b => b.addEventListener('click', () => {
    const t = state.tasks.find(x => x.id === b.dataset.toggleTask);
    if (t && !t.done) {
      t.done = true; state.momentumXP += 15; saveState(); render();
      showToast(`+15 XP — Done: "${t.title}"`, () => { t.done = false; state.momentumXP = Math.max(0, state.momentumXP - 15); saveState(); render(); });
    }
  }));
  document.querySelectorAll('[data-focus-task]').forEach(b => b.addEventListener('click', () => {
    const t = state.tasks.find(x => x.id === b.dataset.focusTask);
    if (t) { startFocusPreset(Math.min(45, Math.max(5, t.minutes || 15)), 5, t.title); state.focusSub = 'focus'; navigate('focus'); }
  }));
  document.getElementById('home-w-plus')?.addEventListener('click', () => { state.hydration = Math.min(20, state.hydration + 1); state.bodyCheck.water = true; addXP(5, 'Hydration logged'); render(); });
  document.getElementById('home-w-minus')?.addEventListener('click', () => { state.hydration = Math.max(0, state.hydration - 1); if (state.hydration === 0) state.bodyCheck.water = false; saveState(); render(); });
}

/* -------------------------------- TODAY -------------------------------- */
function viewToday() {
  const sub = state.todaySub || 'tasks';
  return `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">Today</h2>
          <p class="text-sm text-muted">Tasks, guided routines, schedule countdowns & brain dump.</p>
        </div>
        ${subTabs([['tasks', 'Tasks'], ['routines', 'Routines'], ['schedule', 'Schedule'], ['dump', 'Brain Dump']], sub, 'data-today-sub')}
      </div>
      ${sub === 'tasks' ? renderTodayTasks() : sub === 'routines' ? renderTodayRoutines() : sub === 'schedule' ? renderTodaySchedule() : renderTodayDump()}
    </div>`;
}

function renderTodayTasks() {
  const filtered = state.filterByEnergy ? state.tasks.filter(t => t.done || t.energy <= Math.min(3, Math.ceil(state.energy / 1.6))) : state.tasks;
  const open = filtered.filter(t => !t.done).sort((a, b) => (b.priority === 'urgent' ? 1 : 0) - (a.priority === 'urgent' ? 1 : 0));
  const done = filtered.filter(t => t.done);
  return `
    <section class="card p-4 sm:p-5">
      <form id="add-task-form" class="flex flex-col sm:flex-row gap-2.5">
        <input id="new-task-title" type="text" placeholder="Add a small doable task..." class="flex-1 px-3.5 py-2.5 rounded-xl text-sm" required />
        <div class="flex flex-wrap gap-2">
          <select id="new-task-prio" class="px-2.5 py-2 rounded-xl text-sm"><option value="urgent">Urgent</option><option value="medium" selected>Normal</option><option value="low">Low</option></select>
          <select id="new-task-mins" class="px-2.5 py-2 rounded-xl text-sm"><option value="5">5m</option><option value="15" selected>15m</option><option value="25">25m</option><option value="45">45m</option></select>
          <select id="new-task-energy" class="px-2.5 py-2 rounded-xl text-sm"><option value="1">Low E</option><option value="2" selected>Med E</option><option value="3">High E</option></select>
          <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-accent text-white">Add</button>
        </div>
      </form>
      <div class="flex flex-wrap items-center justify-between gap-2 mt-3.5 pt-3 border-t border-theme">
        <label class="inline-flex items-center gap-2 text-xs font-medium text-muted cursor-pointer">
          <input id="toggle-energy-filter" type="checkbox" ${state.filterByEnergy ? 'checked' : ''} class="rounded" />
          <span>Filter to match my current energy (${state.energy}/5)</span>
        </label>
        <div class="flex items-center gap-3"><button type="button" id="today-pick-one" class="text-xs font-semibold text-accent hover:underline">Pick 1 for me</button><span class="text-xs text-muted">${open.length} open · ${done.length} done</span></div>
      </div>
    </section>
    <div class="space-y-2.5">
      ${open.length === 0 ? `<div class="card p-6 text-center text-sm text-muted">No open tasks match this filter.</div>` : open.map(t => `
        <div class="card p-4">
          <div class="flex items-start gap-3">
            <button data-task-done="${t.id}" class="mt-0.5 w-5 h-5 rounded-md border-2 border-calm-500/60 shrink-0 hover:bg-calm-500/10" aria-label="Mark done"></button>
            <div class="flex-1 min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                ${t.priority === 'urgent' ? `<span class="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-terra-500/15 text-terra-600">Urgent</span>` : ''}
                <span class="text-sm font-semibold">${escapeHtml(t.title)}</span>
              </div>
              <div class="text-xs text-muted mt-1">~${t.minutes} min · ${t.energy === 1 ? 'Low Energy' : t.energy === 2 ? 'Medium' : 'High Energy'}</div>
              ${t.steps?.length ? `<div class="mt-2.5 pl-2.5 border-l-2 border-calm-500/25 space-y-1.5">${t.steps.map(s => `<label class="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" data-step-task="${t.id}" data-step-id="${s.id}" ${s.done ? 'checked' : ''} class="rounded" /><span class="${s.done ? 'line-through text-muted' : ''}">${escapeHtml(s.text)}</span></label>`).join('')}</div>` : ''}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button data-task-shrink="${t.id}" title="Break into tiny steps" class="p-2 rounded-lg hover:bg-calm-500/15 text-accent"><i data-lucide="wand-2" class="w-4 h-4"></i></button>
              <button data-task-focus="${t.id}" title="Focus on this task" class="p-2 rounded-lg hover:bg-sage-500/15 text-sage-600"><i data-lucide="play" class="w-4 h-4"></i></button>
              <button data-task-del="${t.id}" title="Delete" class="p-2 rounded-lg hover:bg-terra-500/15 text-muted hover:text-terra-500"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
            </div>
          </div>
        </div>`).join('')}
    </div>
    ${done.length ? `<section class="card p-4"><div class="flex items-center justify-between mb-2"><h3 class="text-xs font-bold uppercase text-muted">Completed (${done.length})</h3><button id="clear-done-tasks" class="text-xs text-muted hover:text-terra-500">Clear</button></div><div class="space-y-2">${done.map(t => `<div class="flex items-center gap-3 text-sm text-muted"><button data-task-done="${t.id}" class="w-5 h-5 rounded-md bg-sage-500 text-white flex items-center justify-center shrink-0"><i data-lucide="check" class="w-3.5 h-3.5"></i></button><span class="line-through flex-1 truncate">${escapeHtml(t.title)}</span></div>`).join('')}</div></section>` : ''}
  `;
}

const ND_ROUTINE_TEMPLATES = [
  { id: 'tpl-sensory', name: 'Sensory Reset', tag: 'Overstimulation', minutes: 5, steps: ['Dim lights or close eyes', 'Switch to brown noise or silence', 'Unclench jaw, drop shoulders', 'Sip cool water or warm tea', '2 minutes with zero screens'] },
  { id: 'tpl-unfreeze', name: 'Task-Initiation Ramp', tag: 'Unfreeze', minutes: 6, steps: ['Stand up and stretch for 20s', 'Drink a few sips of water', 'Clear one small desk spot', 'Open only the single tab/doc you need', 'Start a 2-minute ugly-draft timer'] },
  { id: 'tpl-transition', name: 'Transition Buffer', tag: 'Context Switch', minutes: 8, steps: ['Drop bag & keys in one spot', 'Change into comfortable clothes', 'Wash hands or rinse face', 'Grab a quick easy snack', '3 slow exhales before next block'] },
  { id: 'tpl-bedtime', name: 'Bedtime Shutdown', tag: 'Racing Brain', minutes: 10, steps: ['Write 1 line for tomorrow in Brain Dump', 'Plug phone slightly out of reach', 'Brush teeth & take evening meds if any', 'Turn on warm dim lamp only', 'Play soft brown noise or rain'] },
  { id: 'tpl-lowenergy', name: 'Low-Energy Bare Minimum', tag: 'Survival Day', minutes: 5, steps: ['Open blinds or step near a window', 'Sip water', 'Eat 1 zero-prep protein bite', 'Brush teeth or use mouthwash', 'Pick just 1 tiny win for today'] },
  { id: 'tpl-waiting', name: 'Waiting-Mode Breaker', tag: 'Time Blindness', minutes: 4, steps: ['Set an alarm 25m before you must leave', 'Write down what you can stop instantly', 'Do one 3-minute mini chore or stretch', 'Check keys/wallet/water bottle once'] }
];

function openRoutineEditor(existingId = null) {
  const existing = existingId ? state.routines.find(r => r.id === existingId) : null;
  const name = existing ? existing.name : '';
  const mins = existing ? existing.minutes : 5;
  const stepsText = existing ? existing.steps.join('\n') : '';
  openDetailModal(existing ? `Edit Routine` : 'New Custom Routine', `
    <form id="routine-edit-form" class="space-y-3">
      <div class="grid grid-cols-[1fr_92px] gap-2">
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">Routine Name</label>
          <input id="re-name" type="text" value="${escapeHtml(name)}" placeholder="e.g. Afternoon Reset" class="w-full px-3 py-2 rounded-xl text-sm" required />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">Minutes</label>
          <input id="re-mins" type="number" min="1" max="180" value="${mins}" class="w-full px-2.5 py-2 rounded-xl text-sm" required />
        </div>
      </div>
      <div>
        <label class="block text-[11px] font-semibold text-muted mb-1">Steps (one step per line)</label>
        <textarea id="re-steps" rows="6" placeholder="Drink water&#10;Clear desk&#10;Pick 1 tiny task" class="w-full p-3 rounded-xl text-sm" required>${escapeHtml(stepsText)}</textarea>
      </div>
      <div class="flex items-center justify-between gap-2 pt-1">
        ${existing ? `<button type="button" id="re-delete" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-terra-500/15 text-terra-600">Delete</button>` : `<span></span>`}
        <div class="flex gap-2">
          <button type="button" id="re-cancel" class="px-4 py-2 rounded-xl text-xs font-semibold surface-muted">Cancel</button>
          <button type="submit" class="px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white">${existing ? 'Save Changes' : 'Create Routine'}</button>
        </div>
      </div>
    </form>
  `);
  document.getElementById('re-cancel')?.addEventListener('click', closeDetailModal);
  document.getElementById('re-delete')?.addEventListener('click', () => {
    const idx = state.routines.findIndex(r => r.id === existingId);
    const removed = idx >= 0 ? state.routines[idx] : null;
    state.routines = state.routines.filter(r => r.id !== existingId);
    if (state.activeRoutine?.id === existingId) state.activeRoutine = null;
    closeDetailModal(); saveState();
    showToast('Routine deleted.', removed ? () => { state.routines.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  });
  document.getElementById('routine-edit-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const nm = document.getElementById('re-name').value.trim();
    const mn = Math.max(1, Number(document.getElementById('re-mins').value) || 5);
    const st = document.getElementById('re-steps').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!nm || !st.length) { showToast('Add a name and at least 1 step.'); return; }
    if (existing) {
      existing.name = nm; existing.minutes = mn; existing.steps = st;
      showToast('Routine updated!');
    } else {
      state.routines.push({ id: 'rt-' + Date.now(), name: nm, minutes: mn, steps: st });
      showToast('Custom routine added!');
    }
    closeDetailModal(); saveState(); render();
  });
}

function renderTodayRoutines() {
  const ar = state.activeRoutine ? state.routines.find(r => r.id === state.activeRoutine.id) : null;
  return `
    ${ar ? `<section class="card p-6 border-2 border-calm-500/40">
      <div class="flex items-center justify-between mb-3"><div><span class="text-xs font-semibold text-accent uppercase">Now Running</span><h3 class="text-lg font-bold">${escapeHtml(ar.name)}</h3></div><button id="stop-routine" class="px-3 py-1.5 rounded-lg text-xs font-semibold surface-muted">Exit</button></div>
      <div class="progress-bar-track h-2 mb-4"><div class="h-full bg-sage-500 rounded-full" style="width:${Math.round(((state.activeRoutine.stepIdx + 1) / ar.steps.length) * 100)}%"></div></div>
      <div class="p-5 rounded-2xl surface-muted text-center mb-4"><div class="text-xs text-muted mb-1">Step ${state.activeRoutine.stepIdx + 1} of ${ar.steps.length}</div><div class="text-lg font-bold">${escapeHtml(ar.steps[state.activeRoutine.stepIdx])}</div></div>
      <div class="flex justify-between"><button id="prev-r-step" class="px-4 py-2 rounded-xl text-sm surface-muted" ${state.activeRoutine.stepIdx === 0 ? 'disabled style="opacity:.4"' : ''}>Back</button><button id="next-r-step" class="px-5 py-2 rounded-xl text-sm font-semibold bg-accent text-white">${state.activeRoutine.stepIdx + 1 === ar.steps.length ? 'Finish (+20 XP)' : 'Next Step'}</button></div>
    </section>` : ''}
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs text-muted">Guided, step-by-step routines — edit any card or add a neurodivergent-friendly template.</p>
      <button type="button" id="btn-new-routine" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-accent text-white">+ New Routine</button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      ${state.routines.map(r => `<div class="card p-5 flex flex-col">
        <div class="flex items-start justify-between gap-2 mb-2">
          <h3 class="text-base font-bold leading-tight">${escapeHtml(r.name)}</h3>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="text-[11px] px-2 py-0.5 rounded-full surface-muted text-muted">${r.minutes}m</span>
            <button type="button" data-edit-routine="${r.id}" class="text-[11px] font-semibold text-accent hover:underline">Edit</button>
            <button type="button" data-del-routine="${r.id}" class="text-muted hover:text-terra-500 p-0.5" title="Delete routine"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>
        </div>
        <ul class="space-y-1.5 text-xs text-muted mb-4 flex-1">${r.steps.map((s, i) => `<li class="flex gap-2"><span class="font-semibold text-accent">${i + 1}.</span><span>${escapeHtml(s)}</span></li>`).join('')}</ul>
        <button data-run-routine="${r.id}" class="w-full py-2.5 rounded-xl text-sm font-semibold bg-accent-soft text-accent">Start Guided Run</button>
      </div>`).join('')}
    </div>
    <details class="card">
      <summary class="px-4 py-3 flex items-center justify-between cursor-pointer list-none select-none text-xs font-bold">
        <span>+ Add Neurodivergent-Friendly Routines (${ND_ROUTINE_TEMPLATES.length})</span>
        <span class="text-[11px] font-normal text-muted">1-tap templates</span>
      </summary>
      <div class="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${ND_ROUTINE_TEMPLATES.map(tpl => {
          const added = state.routines.some(r => r.name.toLowerCase() === tpl.name.toLowerCase());
          return `<div class="p-3 rounded-xl surface-muted flex flex-col gap-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold">${escapeHtml(tpl.name)}</span>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent">${escapeHtml(tpl.tag)}</span>
            </div>
            <p class="text-[11px] text-muted flex-1">${tpl.steps.length} steps · ${tpl.minutes}m — ${escapeHtml(tpl.steps[0])}, ${escapeHtml(tpl.steps[1].toLowerCase())}...</p>
            <button type="button" data-add-nd-routine="${tpl.id}" class="w-full py-1.5 rounded-lg text-[11px] font-semibold ${added ? 'bg-sage-500/15 text-sage-600' : 'bg-accent text-white'}">${added ? '✓ Added' : '+ Add Routine'}</button>
          </div>`;
        }).join('')}
      </div>
    </details>`;
}

const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function fmt12h(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '';
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m || 0).padStart(2, '0')} ${ap}`;
}
function shiftHours(start, end) {
  const [sh, sm] = String(start || '00:00').split(':').map(Number);
  const [eh, em] = String(end || '00:00').split(':').map(Number);
  let diff = (eh * 60 + em) - (sh * 60 + sm);
  if (diff <= 0) diff += 1440;
  return Number((diff / 60).toFixed(1));
}
function getNextWorkShift() {
  const shifts = (state.workSchedule?.shifts || []).filter(s => s.active !== false);
  if (!shifts.length) return null;
  const now = new Date();
  const today = now.getDay();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  let best = null, bestOffset = 99999;
  shifts.forEach(s => {
    const [sh, sm] = String(s.start || '00:00').split(':').map(Number);
    let dayDiff = (Number(s.day) - today + 7) % 7;
    const startMins = sh * 60 + sm;
    if (dayDiff === 0 && startMins <= nowMins) dayDiff = 7;
    const totalOffset = dayDiff * 1440 + (startMins - nowMins);
    if (totalOffset < bestOffset) { bestOffset = totalOffset; best = { ...s, dayDiff }; }
  });
  return best;
}
function getWeeklyWorkHours() {
  return Number((state.workSchedule?.shifts || []).filter(s => s.active !== false).reduce((acc, s) => acc + shiftHours(s.start, s.end), 0).toFixed(1));
}

function isHourInBlock(h, start, end) {
  const s = Number(start) || 0, e = Number(end) || 0;
  if (s === e) return true;
  return s < e ? (h >= s && h < e) : (h >= s || h < e);
}
function fmtHourLabel(h) {
  const hr = ((Number(h) % 24) + 24) % 24;
  return `${hr % 12 || 12}:00 ${hr >= 12 ? 'PM' : 'AM'}`;
}
function openDayBlockEditor(blockId = null) {
  if (!Array.isArray(state.dayBlocks)) state.dayBlocks = structuredClone(DEFAULT_STATE.dayBlocks);
  const existing = blockId ? state.dayBlocks.find(b => b.id === blockId) : null;
  openDetailModal(existing ? 'Edit Day Block' : 'Add Day Block', `
    <form id="db-edit-form" class="space-y-3">
      <div>
        <label class="block text-[11px] font-semibold text-muted mb-1">Block Name</label>
        <input id="db-slot" type="text" value="${escapeHtml(existing?.slot || '')}" placeholder="e.g. Pre-Shift Prep" class="w-full px-3 py-2 rounded-xl text-sm" required />
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">Start Hour (0–23)</label>
          <input id="db-start" type="number" min="0" max="23" value="${existing ? existing.startHour : 9}" class="w-full px-3 py-2 rounded-xl text-sm" required />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">End Hour (0–23)</label>
          <input id="db-end" type="number" min="0" max="23" value="${existing ? existing.endHour : 12}" class="w-full px-3 py-2 rounded-xl text-sm" required />
        </div>
      </div>
      <div>
        <label class="block text-[11px] font-semibold text-muted mb-1">Focus / Intention</label>
        <input id="db-focus" type="text" value="${escapeHtml(existing?.focus || '')}" placeholder="e.g. Hydrate, deep work, rest..." class="w-full px-3 py-2 rounded-xl text-sm" required />
      </div>
      <div class="flex items-center justify-between gap-2 pt-1">
        ${existing ? `<button type="button" id="db-delete" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-terra-500/15 text-terra-600">Delete</button>` : `<span></span>`}
        <div class="flex gap-2">
          <button type="button" id="db-cancel" class="px-4 py-2 rounded-xl text-xs font-semibold surface-muted">Cancel</button>
          <button type="submit" class="px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Save</button>
        </div>
      </div>
    </form>
  `);
  document.getElementById('db-cancel')?.addEventListener('click', closeDetailModal);
  document.getElementById('db-delete')?.addEventListener('click', () => {
    const idx = state.dayBlocks.findIndex(b => b.id === blockId);
    const removed = idx >= 0 ? state.dayBlocks[idx] : null;
    state.dayBlocks = state.dayBlocks.filter(b => b.id !== blockId);
    closeDetailModal(); saveState();
    showToast('Day block deleted.', removed ? () => { state.dayBlocks.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  });
  document.getElementById('db-edit-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const slot = document.getElementById('db-slot').value.trim();
    const startHour = Math.max(0, Math.min(23, Number(document.getElementById('db-start').value) || 0));
    const endHour = Math.max(0, Math.min(23, Number(document.getElementById('db-end').value) || 0));
    const focus = document.getElementById('db-focus').value.trim();
    if (existing) { existing.slot = slot; existing.startHour = startHour; existing.endHour = endHour; existing.focus = focus; }
    else state.dayBlocks.push({ id: 'db-' + Date.now(), slot, startHour, endHour, focus });
    state.dayBlocks.sort((a, b) => a.startHour - b.startHour);
    closeDetailModal(); saveState(); showToast('Schedule block saved!'); render();
  });
}

function openCountdownEditor(cdId) {
  const existing = state.countdowns.find(c => c.id === cdId);
  if (!existing) return;
  openDetailModal('Edit Countdown', `
    <form id="cd-edit-form" class="space-y-3">
      <div>
        <label class="block text-[11px] font-semibold text-muted mb-1">Event / Deadline</label>
        <input id="cde-title" type="text" value="${escapeHtml(existing.title)}" class="w-full px-3 py-2 rounded-xl text-sm" required />
      </div>
      <div>
        <label class="block text-[11px] font-semibold text-muted mb-1">Days Left</label>
        <input id="cde-days" type="number" min="0" value="${existing.daysLeft}" class="w-full px-3 py-2 rounded-xl text-sm" required />
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" id="cde-cancel" class="px-4 py-2 rounded-xl text-xs font-semibold surface-muted">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Save</button>
      </div>
    </form>
  `);
  document.getElementById('cde-cancel')?.addEventListener('click', closeDetailModal);
  document.getElementById('cd-edit-form')?.addEventListener('submit', e => {
    e.preventDefault();
    existing.title = document.getElementById('cde-title').value.trim();
    existing.daysLeft = Math.max(0, Number(document.getElementById('cde-days').value) || 0);
    closeDetailModal(); saveState(); showToast('Countdown updated!'); render();
  });
}

function openShiftEditor(shiftId) {
  const existing = (state.workSchedule?.shifts || []).find(s => s.id === shiftId);
  if (!existing) return;
  openDetailModal('Edit Work Shift', `
    <form id="ws-edit-form" class="space-y-3">
      <div>
        <label class="block text-[11px] font-semibold text-muted mb-1">Day</label>
        <select id="wse-day" class="w-full px-3 py-2 rounded-xl text-sm">${DOW_SHORT.map((d, i) => `<option value="${i}" ${Number(existing.day) === i ? 'selected' : ''}>${d}</option>`).join('')}</select>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">Start</label>
          <input id="wse-start" type="time" value="${existing.start}" class="w-full px-3 py-2 rounded-xl text-sm" required />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">End</label>
          <input id="wse-end" type="time" value="${existing.end}" class="w-full px-3 py-2 rounded-xl text-sm" required />
        </div>
      </div>
      <div>
        <label class="block text-[11px] font-semibold text-muted mb-1">Label (optional)</label>
        <input id="wse-label" type="text" value="${escapeHtml(existing.label || '')}" placeholder="e.g. Shift" class="w-full px-3 py-2 rounded-xl text-sm" />
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" id="wse-cancel" class="px-4 py-2 rounded-xl text-xs font-semibold surface-muted">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Save</button>
      </div>
    </form>
  `);
  document.getElementById('wse-cancel')?.addEventListener('click', closeDetailModal);
  document.getElementById('ws-edit-form')?.addEventListener('submit', e => {
    e.preventDefault();
    existing.day = Number(document.getElementById('wse-day').value) || 0;
    existing.start = document.getElementById('wse-start').value || '18:00';
    existing.end = document.getElementById('wse-end').value || '07:00';
    existing.label = document.getElementById('wse-label').value.trim();
    state.workSchedule.shifts.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
    closeDetailModal(); saveState(); showToast('Shift updated!'); render();
  });
}

function renderTodaySchedule() {
  const hour = new Date().getHours();
  const blocks = (Array.isArray(state.dayBlocks) ? state.dayBlocks : DEFAULT_STATE.dayBlocks)
    .map(b => ({ ...b, active: isHourInBlock(hour, b.startHour, b.endHour) }));
  return `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <section class="card p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-base font-bold">Right Now &amp; Day Blocks</h3>
          <button type="button" id="btn-add-dayblock" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent">+ Add Block</button>
        </div>
        ${blocks.length === 0 ? `<p class="text-xs text-muted py-3 text-center">No day blocks set. Tap <strong>+ Add Block</strong> anytime to add one.</p>` : blocks.map((b, idx) => `<div class="p-3.5 rounded-xl border ${b.active ? 'border-calm-500 bg-accent-soft' : 'border-theme surface-muted'}">
          <div class="flex items-center justify-between gap-2 text-xs font-semibold">
            <span>${escapeHtml(b.slot)} ${b.active ? '· Now' : ''}</span>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-muted">${fmtHourLabel(b.startHour)} – ${fmtHourLabel(b.endHour)}</span>
              <button type="button" data-edit-db="${escapeHtml(b.id || String(idx))}" class="text-accent hover:underline">Edit</button>
              <button type="button" data-del-db="${escapeHtml(b.id || String(idx))}" class="text-muted hover:text-terra-500 p-0.5" title="Delete day block"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
            </div>
          </div>
          <div class="text-sm mt-1">${escapeHtml(b.focus)}</div>
        </div>`).join('')}
      </section>
      <section class="card p-5">
        <h3 class="text-base font-bold mb-3">Countdowns</h3>
        <form id="add-cd-form" class="flex gap-2 mb-3">
          <input id="cd-title" type="text" placeholder="Event or deadline..." class="flex-1 px-3 py-2 rounded-xl text-sm" required />
          <input id="cd-days" type="number" min="0" value="3" class="w-20 px-2.5 py-2 rounded-xl text-sm" />
          <button type="submit" class="px-3.5 py-2 rounded-xl text-sm font-semibold bg-accent text-white">Add</button>
        </form>
        <div class="space-y-2">
          ${state.countdowns.map(c => `<div class="flex items-center justify-between p-3 rounded-xl surface-muted"><span class="text-sm font-medium">${escapeHtml(c.title)}</span><div class="flex items-center gap-2.5"><span class="text-xs font-bold text-accent">${c.daysLeft === 0 ? 'Today!' : `${c.daysLeft}d left`}</span><button type="button" data-edit-cd="${c.id}" class="text-[11px] font-semibold text-accent hover:underline">Edit</button><button data-del-cd="${c.id}" class="text-muted hover:text-terra-500"><i data-lucide="x" class="w-3.5 h-3.5"></i></button></div></div>`).join('')}
        </div>
      </section>
      <section class="card p-5 lg:col-span-2">
        <h3 class="text-base font-bold mb-1">Leave-Time Backward Planner</h3>
        <p class="text-xs text-muted mb-3">Beats time blindness by working backward from when you need to arrive.</p>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Arrive by</label><input id="lp-arrive" type="time" value="${state.leavePlanner.arriveAt}" class="w-full px-2.5 py-2 rounded-xl text-sm" /></div>
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Commute (m)</label><input id="lp-commute" type="number" min="0" value="${state.leavePlanner.commuteMins}" class="w-full px-2.5 py-2 rounded-xl text-sm" /></div>
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Get Ready (m)</label><input id="lp-prep" type="number" min="0" value="${state.leavePlanner.prepMins}" class="w-full px-2.5 py-2 rounded-xl text-sm" /></div>
          <div><label class="block text-[11px] font-semibold text-muted mb-1">Buffer (m)</label><input id="lp-buffer" type="number" min="0" value="${state.leavePlanner.bufferMins}" class="w-full px-2.5 py-2 rounded-xl text-sm" /></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="p-3.5 rounded-xl bg-accent-soft"><div class="text-[11px] font-semibold uppercase text-accent">Start Getting Ready</div><div id="lp-out-prep" class="text-xl font-bold mt-0.5">${calcLeaveTimes().prep}</div></div>
          <div class="p-3.5 rounded-xl bg-warm-500/15"><div class="text-[11px] font-semibold uppercase text-warm-600 dark:text-amber-300">Walk Out the Door</div><div id="lp-out-leave" class="text-xl font-bold mt-0.5">${calcLeaveTimes().leave}</div></div>
        </div>

        <!-- Integrated Work Schedule -->
        ${(() => {
          const ws = state.workSchedule || { site: '', shifts: [] };
          const next = getNextWorkShift();
          const wkHrs = getWeeklyWorkHours();
          return `
            <div class="mt-4 pt-4 border-t border-theme space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-bold flex items-center gap-1.5"><i data-lucide="briefcase" class="w-3.5 h-3.5 text-accent"></i>Work Schedule <span class="font-normal text-muted">· ${wkHrs} hrs/wk</span></div>
                  ${ws.site ? `<div class="text-[11px] text-muted truncate">${escapeHtml(ws.site)}</div>` : ''}
                </div>
                ${next ? `<button type="button" id="ws-sync-next" data-ws-time="${next.start}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent shrink-0">Sync ${next.dayDiff === 0 ? 'Today' : DOW_SHORT[next.day]} (${fmt12h(next.start)})</button>` : ''}
              </div>
              <div class="flex flex-wrap gap-1.5">
                ${(ws.shifts || []).map(s => {
                  const isNext = next && next.id === s.id;
                  const active = s.active !== false;
                  return `<button type="button" data-ws-use="${s.start}" data-ws-label="${DOW_SHORT[s.day]}" class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition ${!active ? 'opacity-45 border-theme surface-muted line-through' : isNext ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted hover:opacity-85'}">${DOW_SHORT[s.day]} · ${fmt12h(s.start)}–${fmt12h(s.end)}</button>`;
                }).join('') || `<span class="text-xs text-muted">No shifts added yet — add yours below to sync Leave Time in one tap.</span>`}
              </div>
              <details class="pt-1" ${(ws.shifts || []).length === 0 ? 'open' : ''}>
                <summary class="text-[11px] font-semibold text-muted cursor-pointer select-none">Edit work schedule &amp; site</summary>
                <div class="mt-2.5 space-y-2.5">
                  <div class="flex gap-2">
                    <input id="ws-site-input" type="text" value="${escapeHtml(ws.site || '')}" placeholder="Work site / location..." class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs" />
                    <button type="button" id="ws-save-site" class="px-3 py-1.5 rounded-lg text-xs font-semibold surface-muted">Save</button>
                  </div>
                  <div class="space-y-1.5">
                    ${(ws.shifts || []).map(s => `<div class="flex items-center justify-between gap-2 text-xs p-2 rounded-lg surface-muted">
                      <button type="button" data-ws-toggle="${s.id}" class="text-left flex-1 min-w-0 ${s.active === false ? 'opacity-50 line-through' : ''}"><strong>${DOW_SHORT[s.day]}</strong> · ${fmt12h(s.start)}–${fmt12h(s.end)} <span class="text-muted">(${shiftHours(s.start, s.end)}h)</span></button>
                      <button type="button" data-ws-edit="${s.id}" class="text-[11px] font-semibold text-accent hover:underline">Edit</button>
                      <button type="button" data-ws-del="${s.id}" class="text-muted hover:text-terra-500"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>
                    </div>`).join('')}
                  </div>
                  <form id="ws-add-form" class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <select id="ws-add-day" class="px-2 py-1.5 rounded-lg text-xs">${DOW_SHORT.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select>
                    <input id="ws-add-start" type="time" value="18:00" class="px-2 py-1.5 rounded-lg text-xs" required />
                    <input id="ws-add-end" type="time" value="07:00" class="px-2 py-1.5 rounded-lg text-xs" required />
                    <button type="submit" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white">+ Add Shift</button>
                  </form>
                </div>
              </details>
            </div>`;
        })()}
      </section>
    </div>`;
}

function renderTodaySchool() {
  const spread = computeStudySpread();
  return `
    <section class="card p-5">
      <div class="flex items-center justify-between mb-3"><h3 class="text-sm font-bold">7-Day Workload Spreader (min/day)</h3><span class="text-xs font-semibold text-accent">Today: ${spread[0].mins} min</span></div>
      <div class="relative h-52 w-full"><canvas id="study-spread-chart"></canvas></div>
    </section>
    <section class="card p-5">
      <h3 class="text-sm font-bold mb-3">Add Assignment</h3>
      <form id="add-assign-form" class="grid grid-cols-1 sm:grid-cols-5 gap-2">
        <input id="assign-title" type="text" placeholder="Assignment title" class="sm:col-span-2 px-3 py-2 rounded-xl text-sm" required />
        <select id="assign-course" class="px-3 py-2 rounded-xl text-sm">${state.courses.map(c => `<option value="${c.id}">${escapeHtml(c.code)}</option>`).join('')}</select>
        <input id="assign-days" type="number" min="1" max="30" value="3" class="px-3 py-2 rounded-xl text-sm" title="Days left" />
        <div class="flex gap-2"><input id="assign-hours" type="number" min="0.5" max="40" step="0.5" value="2" class="w-full px-3 py-2 rounded-xl text-sm" title="Est hrs" /><button type="submit" class="px-3.5 py-2 rounded-xl text-sm font-semibold bg-accent text-white">Add</button></div>
      </form>
    </section>
    <div class="space-y-2.5">
      ${state.assignments.map(a => {
        const c = state.courses.find(x => x.id === a.courseId) || { code: 'GEN', color: '#3b6e8c' };
        const perDay = Math.round(Math.max(0, a.estHours * 60 * (1 - a.progress / 100)) / Math.max(1, a.dueDays));
        return `<div class="card p-4"><div class="flex justify-between items-start mb-2"><div><span class="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style="background:${c.color}">${escapeHtml(c.code)}</span><span class="text-xs text-muted ml-2">Due in ${a.dueDays}d · ${perDay}m/day</span><h4 class="text-sm font-bold mt-1">${escapeHtml(a.title)}</h4></div><button data-del-assign="${a.id}" class="text-muted hover:text-terra-500"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div><div class="flex items-center gap-3"><input type="range" min="0" max="100" step="5" value="${a.progress}" data-prog-assign="${a.id}" class="flex-1" /><span class="text-xs font-semibold w-10 text-right">${a.progress}%</span></div></div>`;
      }).join('')}
    </div>`;
}

function renderTodayDump() {
  return `<section class="card p-5 sm:p-6"><h3 class="text-base font-bold mb-1">Brain Dump</h3><p class="text-sm text-muted mb-3">One thought per line — turns chaos into doable tasks instantly.</p><textarea id="brain-dump-text" rows="7" placeholder="- Email professor&#10;- Buy almonds & pecans&#10;- Clear desk" class="w-full p-3.5 rounded-xl text-sm mb-3"></textarea><div class="flex justify-end gap-2"><button id="brain-dump-clear" class="px-4 py-2 rounded-xl text-sm surface-muted">Clear</button><button id="brain-dump-parse" class="px-5 py-2 rounded-xl text-sm font-semibold bg-accent text-white">Convert to Tasks</button></div></section>`;
}

function bindToday() {
  document.querySelectorAll('[data-today-sub]').forEach(b => b.addEventListener('click', () => { state.todaySub = b.dataset.todaySub; saveState(); render(); }));
  document.getElementById('add-task-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const title = document.getElementById('new-task-title')?.value.trim();
    if (!title) { showToast('Enter a task title first.'); return; }
    state.tasks.unshift({ id: 't-' + Date.now(), title, priority: document.getElementById('new-task-prio')?.value || 'medium', minutes: Number(document.getElementById('new-task-mins')?.value) || 15, energy: Number(document.getElementById('new-task-energy')?.value) || 1, done: false, steps: [] });
    saveState(); showToast('Task added.'); render();
  });
  document.getElementById('toggle-energy-filter')?.addEventListener('change', e => { state.filterByEnergy = e.target.checked; saveState(); render(); });
  document.getElementById('today-pick-one')?.addEventListener('click', openPickForMe);
  document.querySelectorAll('[data-task-done]').forEach(b => b.addEventListener('click', () => { const t = state.tasks.find(x => x.id === b.dataset.taskDone); if (!t) return; t.done = !t.done; if (t.done) addXP(15, `Completed "${t.title}"`); else saveState(); render(); }));
  document.querySelectorAll('[data-step-id]').forEach(cb => cb.addEventListener('change', () => { const t = state.tasks.find(x => x.id === cb.dataset.stepTask); const s = t?.steps.find(x => x.id === cb.dataset.stepId); if (s) { s.done = cb.checked; if (s.done) addXP(3, 'Micro-step done'); else saveState(); render(); } }));
  document.querySelectorAll('[data-task-shrink]').forEach(b => b.addEventListener('click', () => {
    const t = state.tasks.find(x => x.id === b.dataset.taskShrink); if (!t) return;
    if (t.steps?.length) { showToast('Already broken down.'); return; }
    t.steps = [{ id: 's-' + Date.now() + '1', text: `Set up materials for "${t.title}" (2m)`, done: false }, { id: 's-' + Date.now() + '2', text: 'Do an ugly first 20% only', done: false }, { id: 's-' + Date.now() + '3', text: 'Save & celebrate starting', done: false }];
    addXP(5, 'Task shrunk into 3 steps'); render();
  }));
  document.querySelectorAll('[data-task-focus]').forEach(b => b.addEventListener('click', () => { const t = state.tasks.find(x => x.id === b.dataset.taskFocus); if (t) { startFocusPreset(Math.min(45, Math.max(5, t.minutes || 15)), 5, t.title); state.focusSub = 'focus'; navigate('focus'); } }));
  document.querySelectorAll('[data-task-del]').forEach(b => b.addEventListener('click', () => {
    const idx = state.tasks.findIndex(x => x.id === b.dataset.taskDel);
    const removed = idx >= 0 ? state.tasks[idx] : null;
    state.tasks = state.tasks.filter(x => x.id !== b.dataset.taskDel);
    saveState();
    showToast('Task deleted.', removed ? () => { state.tasks.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  }));
  document.getElementById('clear-done-tasks')?.addEventListener('click', () => { state.tasks = state.tasks.filter(t => !t.done); saveState(); render(); });
  document.getElementById('btn-new-routine')?.addEventListener('click', () => openRoutineEditor(null));
  document.querySelectorAll('[data-edit-routine]').forEach(b => b.addEventListener('click', () => openRoutineEditor(b.dataset.editRoutine)));
  document.querySelectorAll('[data-del-routine]').forEach(b => b.addEventListener('click', () => {
    const rid = b.dataset.delRoutine;
    const idx = state.routines.findIndex(r => String(r.id) === String(rid));
    if (idx < 0) return;
    const removed = state.routines[idx];
    state.routines.splice(idx, 1);
    if (state.activeRoutine?.id === removed.id) state.activeRoutine = null;
    saveState();
    showToast('Routine deleted.', () => { state.routines.splice(idx, 0, removed); saveState(); render(); });
    render();
  }));
  document.querySelectorAll('[data-del-db]').forEach(b => b.addEventListener('click', () => {
    const bid = b.dataset.delDb;
    if (!Array.isArray(state.dayBlocks)) state.dayBlocks = structuredClone(DEFAULT_STATE.dayBlocks);
    let idx = state.dayBlocks.findIndex(x => String(x.id) === String(bid));
    if (idx < 0 && /^\d+$/.test(bid)) idx = Number(bid);
    if (idx < 0 || idx >= state.dayBlocks.length) return;
    const removed = state.dayBlocks[idx];
    state.dayBlocks.splice(idx, 1);
    saveState();
    showToast('Day block deleted.', () => { state.dayBlocks.splice(idx, 0, removed); saveState(); render(); });
    render();
  }));
  document.querySelectorAll('[data-add-nd-routine]').forEach(b => b.addEventListener('click', () => {
    const tpl = ND_ROUTINE_TEMPLATES.find(x => x.id === b.dataset.addNdRoutine);
    if (!tpl) return;
    if (state.routines.some(r => r.name.toLowerCase() === tpl.name.toLowerCase())) { showToast('Already in your routines!'); return; }
    state.routines.push({ id: 'rt-' + Date.now(), name: tpl.name, minutes: tpl.minutes, steps: [...tpl.steps] });
    saveState(); showToast(`Added "${tpl.name}"!`); render();
  }));
  document.getElementById('btn-add-dayblock')?.addEventListener('click', () => openDayBlockEditor(null));
  document.querySelectorAll('[data-edit-db]').forEach(b => b.addEventListener('click', () => openDayBlockEditor(b.dataset.editDb)));
  document.querySelectorAll('[data-edit-cd]').forEach(b => b.addEventListener('click', () => openCountdownEditor(b.dataset.editCd)));
  document.querySelectorAll('[data-ws-edit]').forEach(b => b.addEventListener('click', () => openShiftEditor(b.dataset.wsEdit)));
  document.querySelectorAll('[data-run-routine]').forEach(b => b.addEventListener('click', () => { state.activeRoutine = { id: b.dataset.runRoutine, stepIdx: 0 }; saveState(); render(); }));
  document.getElementById('stop-routine')?.addEventListener('click', () => { state.activeRoutine = null; saveState(); render(); });
  document.getElementById('prev-r-step')?.addEventListener('click', () => { if (state.activeRoutine?.stepIdx > 0) { state.activeRoutine.stepIdx--; saveState(); render(); } });
  document.getElementById('next-r-step')?.addEventListener('click', () => { const r = state.routines.find(x => x.id === state.activeRoutine?.id); if (!r) return; if (state.activeRoutine.stepIdx + 1 >= r.steps.length) { state.activeRoutine = null; addXP(20, `Completed "${r.name}"`); } else { state.activeRoutine.stepIdx++; saveState(); } render(); });
  document.getElementById('add-cd-form')?.addEventListener('submit', e => { e.preventDefault(); const title = document.getElementById('cd-title')?.value.trim(); if (!title) { showToast('Enter a countdown label.'); return; } state.countdowns.unshift({ id: 'cd-' + Date.now(), title, daysLeft: Math.max(0, Number(document.getElementById('cd-days')?.value) || 0) }); saveState(); showToast('Countdown added.'); render(); });
  document.querySelectorAll('[data-del-cd]').forEach(b => b.addEventListener('click', () => {
    const idx = state.countdowns.findIndex(x => x.id === b.dataset.delCd);
    const removed = idx >= 0 ? state.countdowns[idx] : null;
    state.countdowns = state.countdowns.filter(x => x.id !== b.dataset.delCd);
    saveState();
    showToast('Countdown removed.', removed ? () => { state.countdowns.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  }));
  ['lp-arrive', 'lp-commute', 'lp-prep', 'lp-buffer'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      state.leavePlanner.arriveAt = document.getElementById('lp-arrive').value || '14:00';
      state.leavePlanner.commuteMins = Number(document.getElementById('lp-commute').value) || 0;
      state.leavePlanner.prepMins = Number(document.getElementById('lp-prep').value) || 0;
      state.leavePlanner.bufferMins = Number(document.getElementById('lp-buffer').value) || 0;
      saveState();
      const lt = calcLeaveTimes();
      document.getElementById('lp-out-prep').textContent = lt.prep;
      document.getElementById('lp-out-leave').textContent = lt.leave;
    });
  });
  const applyShiftTime = (timeStr, label) => {
    if (!timeStr) return;
    state.leavePlanner.arriveAt = timeStr;
    saveState();
    const inp = document.getElementById('lp-arrive');
    if (inp) inp.value = timeStr;
    const lt = calcLeaveTimes();
    const pEl = document.getElementById('lp-out-prep');
    const lEl = document.getElementById('lp-out-leave');
    if (pEl) pEl.textContent = lt.prep;
    if (lEl) lEl.textContent = lt.leave;
    showToast(`Leave time synced to ${label ? label + ' ' : ''}${fmt12h(timeStr)}!`);
  };
  document.getElementById('ws-sync-next')?.addEventListener('click', (e) => applyShiftTime(e.currentTarget.dataset.wsTime, 'next shift'));
  document.querySelectorAll('[data-ws-use]').forEach(b => b.addEventListener('click', () => applyShiftTime(b.dataset.wsUse, b.dataset.wsLabel)));
  document.getElementById('ws-save-site')?.addEventListener('click', () => {
    if (!state.workSchedule) state.workSchedule = structuredClone(DEFAULT_STATE.workSchedule);
    state.workSchedule.site = document.getElementById('ws-site-input')?.value.trim() || '';
    saveState(); showToast('Work site saved.'); render();
  });
  document.querySelectorAll('[data-ws-toggle]').forEach(b => b.addEventListener('click', () => {
    const sh = (state.workSchedule?.shifts || []).find(x => x.id === b.dataset.wsToggle);
    if (!sh) return;
    sh.active = sh.active === false;
    saveState(); render();
  }));
  document.querySelectorAll('[data-ws-del]').forEach(b => b.addEventListener('click', () => {
    if (!state.workSchedule) return;
    const arr = state.workSchedule.shifts || [];
    const idx = arr.findIndex(x => x.id === b.dataset.wsDel);
    const removed = idx >= 0 ? arr[idx] : null;
    state.workSchedule.shifts = arr.filter(x => x.id !== b.dataset.wsDel);
    saveState();
    showToast('Shift deleted.', removed ? () => { state.workSchedule.shifts.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  }));
  document.getElementById('ws-add-form')?.addEventListener('submit', e => {
    e.preventDefault();
    if (!state.workSchedule) state.workSchedule = { site: '', shifts: [] };
    const day = Number(document.getElementById('ws-add-day')?.value) || 0;
    const start = document.getElementById('ws-add-start')?.value || '18:00';
    const end = document.getElementById('ws-add-end')?.value || '07:00';
    state.workSchedule.shifts.push({ id: 'ws-' + Date.now(), day, start, end, label: 'Shift', active: true });
    state.workSchedule.shifts.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
    saveState(); showToast('Shift added!'); render();
  });
  document.getElementById('brain-dump-clear')?.addEventListener('click', () => document.getElementById('brain-dump-text').value = '');
  document.getElementById('brain-dump-parse')?.addEventListener('click', () => {
    const lines = document.getElementById('brain-dump-text').value.split(/\n+/).map(l => l.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean);
    if (!lines.length) { showToast('Type at least one line.'); return; }
    lines.reverse().forEach((title, i) => state.tasks.unshift({ id: 't-' + Date.now() + '-' + i, title, minutes: 15, energy: 1, priority: 'medium', done: false, steps: [] }));
    state.homeSub = 'tasks'; addXP(10, `Captured ${lines.length} tasks`); render();
  });

}

/* -------------------------------- MEALS -------------------------------- */
function viewMeals() {
  const sub = state.mealsSub || 'diary';
  const totals = getMealsTotals();
  const targets = getMacroTargets();
  syncMealConsistency(totals);
  const calLeft = Math.max(0, targets.cal - totals.cal);
  const proLeft = Math.max(0, targets.protein - totals.protein);
  const calPct = Math.min(100, Math.round(totals.cal / targets.cal * 100));
  const hour = new Date().getHours();
  const needsFuelNudge = hour >= 14 && calPct < 30;
  const goalKey = state.fitnessPrefs?.goalKey || 'gain_weight';
  const medFuelNudge = state.user?.medCheck === 'Taken'
    ? 'Meds logged: if midday appetite feels low, lean on a protein breakfast + calorie-dense evening snack. '
    : '';
  const workoutFuelTip = medFuelNudge + (state.bodyCheck?.moved
    ? 'Post-workout cue: 25–35g protein + carbs helps recovery and muscle building.'
    : (goalKey === 'gain_weight' || goalKey === 'build_muscle')
      ? 'Pre-workout cue: light carbs + a bit of protein 60–90 min before lifting fuels output.'
      : 'Steady fueling cue: include protein and fiber with meals to keep focus even.');

  return `
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div><h2 class="text-2xl font-bold tracking-tight">Fuel &amp; Meals</h2><p class="text-xs text-muted">Goal-synced macros, no-cook options, scanner &amp; smart groceries.</p></div>
        ${subTabs([['diary', 'Diary'], ['recipes', 'Recipes'], ['groceries', 'Groceries'], ['prefs', 'Goals & Notes']], sub, 'data-meals-sub')}
      </div>

      <!-- Consolidated Macro Summary + 7-Day Consistency Card -->
      <section class="card p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span class="px-2.5 py-0.5 rounded-full font-semibold ${targets.auto ? 'bg-sage-500/15 text-sage-700 dark:text-emerald-300' : 'surface-muted text-muted'}">
            ${targets.auto ? `${escapeHtml(targets.goalLabel)}${targets.weightLb ? ` · ${targets.weightLb} lb` : ''}${targets.targetWeightLb ? ` → ${targets.targetWeightLb} lb` : ''}` : 'Custom targets'}
          </span>
          <button type="button" data-meals-sub="prefs" class="text-accent font-semibold hover:underline">Adjust goal →</button>
        </div>
        ${(() => {
          const mProf = getRelevantMacrosForGoal(goalKey);
          const meta = {
            cal: { label: 'Energy', cur: totals.cal, tgt: targets.cal, unit: ' kcal', bar: 'bg-warm-500' },
            protein: { label: 'Protein', cur: totals.protein, tgt: targets.protein, unit: 'g', bar: 'bg-sage-500' },
            carbs: { label: 'Carbs', cur: totals.carbs, tgt: targets.carbs, unit: 'g', bar: 'bg-accent' },
            fat: { label: 'Fat', cur: totals.fat, tgt: targets.fat, unit: 'g', bar: 'bg-amber-500' },
            fiber: { label: 'Fiber', cur: totals.fiber, tgt: targets.fiber, unit: 'g', bar: 'bg-emerald-500' }
          };
          const barHtml = (k, big) => {
            const m = meta[k];
            const p = Math.min(100, Math.round((m.cur / Math.max(1, m.tgt)) * 100));
            return `<div><div class="flex justify-between ${big ? 'text-xs' : 'text-[11px]'} font-semibold mb-1"><span class="text-muted">${m.label}</span><span class="tabular-nums">${m.cur}${m.unit === 'g' ? 'g' : ''} / ${m.tgt}${m.unit}</span></div><div class="progress-bar-track ${big ? 'h-2' : 'h-1.5'}"><div class="h-full ${m.bar} rounded-full transition-all" style="width:${p}%"></div></div></div>`;
          };
          const remParts = mProf.all.map(k => {
            const m = meta[k];
            const left = Math.max(0, m.tgt - m.cur);
            return left > 0 ? `<strong class="text-slate-700 dark:text-slate-200">${left}${m.unit === ' kcal' ? ' kcal' : 'g ' + m.label[0]}</strong>` : null;
          }).filter(Boolean);
          const secCols = mProf.secondary.length === 1 ? 'grid-cols-1' : mProf.secondary.length === 2 ? 'grid-cols-2' : 'grid-cols-3';
          return `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${mProf.primary.map(k => barHtml(k, true)).join('')}
            </div>
            ${mProf.secondary.length ? `<div class="grid ${secCols} gap-2.5">${mProf.secondary.map(k => barHtml(k, false)).join('')}</div>` : ''}
            <div class="pt-2.5 border-t border-theme flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div class="${needsFuelNudge && mProf.all.includes('cal') ? 'text-terra-600 dark:text-amber-300 font-semibold' : 'text-muted'}">
                ${needsFuelNudge && mProf.all.includes('cal') ? 'Past 2 PM & under 30% — grab a quick no-cook bite?' : (!remParts.length ? 'Daily goal macros hit!' : `Left: ${remParts.join(' · ')}`)}
              </div>
              <div class="flex items-center gap-1.5" title="7-Day Fuel Consistency (days ≥80% target)">
                <span class="text-[10px] text-muted font-semibold">7d:</span>
                ${(state.mealConsistency || []).map(d => `<span title="${d.day}: ${d.pct}%" class="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-bold ${d.hit ? 'bg-sage-500 text-white' : 'surface-muted text-muted'}">${d.hit ? '✓' : d.day[0]}</span>`).join('')}
              </div>
            </div>
            <p class="text-[11px] text-muted leading-snug"><strong class="text-slate-700 dark:text-slate-200">Best next move:</strong> ${escapeHtml(getFuelGapStrategy())}</p>`;
        })()}
      </section>

      ${sub === 'diary' ? renderMealsDiary() : sub === 'recipes' ? renderMealsRecipes() : sub === 'groceries' ? renderMealsGroceries() : renderMealsPrefs()}
      ${renderAppleHealthCard('food')}
    </div>`;
}

/* ---------------- FAST FOOD PICKER & RESTAURANT MENU IMPORTER (FDA 21 CFR 101.11) ---------------- */
const FAST_FOOD_MENUS = [
  // Chipotle (official published nutrition)
  { id: 'ff-ch-1', chain: 'Chipotle', name: 'Chicken Burrito Bowl (rice, black beans, salsa, cheese)', cal: 710, protein: 50, carbs: 72, fat: 24, fiber: 11 },
  { id: 'ff-ch-2', chain: 'Chipotle', name: 'Double Chicken High-Protein Bowl (lettuce, black beans, fajita, salsa)', cal: 570, protein: 72, carbs: 36, fat: 15, fiber: 9 },
  { id: 'ff-ch-3', chain: 'Chipotle', name: 'Steak Burrito Bowl (brown rice, pinto beans, pico, lettuce)', cal: 620, protein: 41, carbs: 68, fat: 19, fiber: 11 },
  { id: 'ff-ch-4', chain: 'Chipotle', name: 'Chicken Quesadilla (w/ fajita veg & salsa)', cal: 740, protein: 48, carbs: 56, fat: 35, fiber: 5 },
  { id: 'ff-ch-5', chain: 'Chipotle', name: 'High-Protein Salad (double chicken, fajita, tomatillo salsa)', cal: 460, protein: 66, carbs: 16, fat: 14, fiber: 4 },
  // Chick-fil-A
  { id: 'ff-cfa-1', chain: 'Chick-fil-A', name: 'Grilled Nuggets (12-count)', cal: 200, protein: 38, carbs: 2, fat: 4.5, fiber: 0 },
  { id: 'ff-cfa-2', chain: 'Chick-fil-A', name: 'Grilled Chicken Sandwich', cal: 390, protein: 28, carbs: 44, fat: 12, fiber: 3 },
  { id: 'ff-cfa-3', chain: 'Chick-fil-A', name: 'Chick-fil-A Chicken Sandwich', cal: 440, protein: 29, carbs: 41, fat: 17, fiber: 1 },
  { id: 'ff-cfa-4', chain: 'Chick-fil-A', name: 'Spicy Chicken Sandwich', cal: 450, protein: 28, carbs: 45, fat: 19, fiber: 2 },
  { id: 'ff-cfa-5', chain: 'Chick-fil-A', name: 'Grilled Chicken Cool Wrap (no dressing)', cal: 350, protein: 43, carbs: 32, fat: 13, fiber: 14 },
  { id: 'ff-cfa-6', chain: 'Chick-fil-A', name: 'Cobb Salad w/ Grilled Nuggets (no dressing)', cal: 390, protein: 40, carbs: 20, fat: 18, fiber: 5 },
  // McDonald's
  { id: 'ff-mc-1', chain: "McDonald's", name: 'Egg McMuffin', cal: 310, protein: 17, carbs: 30, fat: 13, fiber: 2 },
  { id: 'ff-mc-2', chain: "McDonald's", name: 'Sausage McMuffin w/ Egg', cal: 480, protein: 20, carbs: 30, fat: 31, fiber: 2 },
  { id: 'ff-mc-3', chain: "McDonald's", name: 'McDouble', cal: 400, protein: 22, carbs: 33, fat: 20, fiber: 2 },
  { id: 'ff-mc-4', chain: "McDonald's", name: '10-Piece Chicken McNuggets', cal: 410, protein: 23, carbs: 25, fat: 24, fiber: 2 },
  { id: 'ff-mc-5', chain: "McDonald's", name: 'Quarter Pounder w/ Cheese', cal: 520, protein: 30, carbs: 42, fat: 26, fiber: 2 },
  // Wendy's
  { id: 'ff-wn-1', chain: "Wendy's", name: 'Grilled Chicken Ranch Wrap', cal: 420, protein: 27, carbs: 42, fat: 16, fiber: 3 },
  { id: 'ff-wn-2', chain: "Wendy's", name: 'Large Chili', cal: 340, protein: 22, carbs: 31, fat: 15, fiber: 7 },
  { id: 'ff-wn-3', chain: "Wendy's", name: 'Parmesan Caesar Chicken Salad (no dressing)', cal: 320, protein: 38, carbs: 14, fat: 13, fiber: 4 },
  { id: 'ff-wn-4', chain: "Wendy's", name: "Dave's Single", cal: 590, protein: 30, carbs: 39, fat: 35, fiber: 2 },
  { id: 'ff-wn-5', chain: "Wendy's", name: 'Jr. Bacon Cheeseburger', cal: 370, protein: 19, carbs: 25, fat: 22, fiber: 1 },
  // Taco Bell
  { id: 'ff-tb-1', chain: 'Taco Bell', name: 'Cantina Chicken Bowl', cal: 490, protein: 25, carbs: 44, fat: 24, fiber: 11 },
  { id: 'ff-tb-2', chain: 'Taco Bell', name: 'Cantina Chicken Soft Taco (2)', cal: 560, protein: 32, carbs: 48, fat: 26, fiber: 6 },
  { id: 'ff-tb-3', chain: 'Taco Bell', name: 'Steak Soft Taco (2, Fresco style)', cal: 320, protein: 22, carbs: 34, fat: 10, fiber: 4 },
  { id: 'ff-tb-4', chain: 'Taco Bell', name: 'Bean Burrito', cal: 360, protein: 14, carbs: 55, fat: 9, fiber: 9 },
  { id: 'ff-tb-5', chain: 'Taco Bell', name: 'Chicken Enchilada Burrito', cal: 380, protein: 18, carbs: 46, fat: 13, fiber: 4 },
  // Subway
  { id: 'ff-sb-1', chain: 'Subway', name: '6" Oven-Roasted Turkey Sub (wheat, veggies)', cal: 270, protein: 18, carbs: 41, fat: 3.5, fiber: 5 },
  { id: 'ff-sb-2', chain: 'Subway', name: '6" Rotisserie-Style Chicken Sub (wheat)', cal: 310, protein: 24, carbs: 40, fat: 6, fiber: 5 },
  { id: 'ff-sb-3', chain: 'Subway', name: 'Footlong Rotisserie-Style Chicken Sub', cal: 620, protein: 48, carbs: 80, fat: 12, fiber: 10 },
  { id: 'ff-sb-4', chain: 'Subway', name: 'Rotisserie-Style Chicken Protein Bowl', cal: 220, protein: 32, carbs: 10, fat: 6, fiber: 4 },
  { id: 'ff-sb-5', chain: 'Subway', name: '6" Steak & Cheese Sub', cal: 360, protein: 25, carbs: 42, fat: 10, fiber: 5 },
  // Panda Express
  { id: 'ff-pe-1', chain: 'Panda Express', name: 'Grilled Teriyaki Chicken + Super Greens', cal: 365, protein: 39, carbs: 24, fat: 13, fiber: 5 },
  { id: 'ff-pe-2', chain: 'Panda Express', name: 'Broccoli Beef + Steamed White Rice', cal: 670, protein: 19, carbs: 100, fat: 7, fiber: 2 },
  { id: 'ff-pe-3', chain: 'Panda Express', name: 'Kung Pao Chicken + Super Greens', cal: 410, protein: 23, carbs: 25, fat: 24, fiber: 6 },
  { id: 'ff-pe-4', chain: 'Panda Express', name: 'Double Grilled Teriyaki Chicken + Steamed Rice', cal: 1070, protein: 72, carbs: 118, fat: 20, fiber: 1 },
  // Panera Bread
  { id: 'ff-pn-1', chain: 'Panera Bread', name: 'Green Goddess Cobb Salad w/ Chicken (Full)', cal: 490, protein: 40, carbs: 24, fat: 27, fiber: 7 },
  { id: 'ff-pn-2', chain: 'Panera Bread', name: 'Turkey Chili (Bowl)', cal: 300, protein: 21, carbs: 32, fat: 10, fiber: 9 },
  { id: 'ff-pn-3', chain: 'Panera Bread', name: 'Smoked Turkey Breast Sandwich (Half)', cal: 280, protein: 19, carbs: 32, fat: 8, fiber: 2 },
  { id: 'ff-pn-4', chain: 'Panera Bread', name: 'Fuji Apple Chicken Salad (Full)', cal: 560, protein: 32, carbs: 41, fat: 31, fiber: 6 },
  // Starbucks
  { id: 'ff-st-1', chain: 'Starbucks', name: 'Spinach, Feta & Egg White Wrap', cal: 290, protein: 20, carbs: 34, fat: 8, fiber: 3 },
  { id: 'ff-st-2', chain: 'Starbucks', name: 'Turkey Bacon, Cheddar & Egg White Sandwich', cal: 230, protein: 17, carbs: 28, fat: 5, fiber: 2 },
  { id: 'ff-st-3', chain: 'Starbucks', name: 'Bacon & Gruyere Sous Vide Egg Bites', cal: 300, protein: 19, carbs: 9, fat: 20, fiber: 0 },
  { id: 'ff-st-4', chain: 'Starbucks', name: 'Egg White & Roasted Red Pepper Egg Bites', cal: 170, protein: 12, carbs: 11, fat: 8, fiber: 0 },
  { id: 'ff-st-5', chain: 'Starbucks', name: 'Eggs & Cheddar Protein Box', cal: 460, protein: 22, carbs: 40, fat: 24, fiber: 5 },
  // Cava
  { id: 'ff-cv-1', chain: 'Cava', name: 'Harissa Avocado Bowl (Chicken)', cal: 730, protein: 42, carbs: 64, fat: 34, fiber: 11 },
  { id: 'ff-cv-2', chain: 'Cava', name: 'Greens + Grains Grilled Chicken Bowl', cal: 590, protein: 44, carbs: 52, fat: 22, fiber: 9 },
  { id: 'ff-cv-3', chain: 'Cava', name: 'Grilled Steak + Feta Pita', cal: 690, protein: 41, carbs: 66, fat: 28, fiber: 6 }
];

function getAllRestaurantItems() {
  const custom = Array.isArray(state.customMenus) ? state.customMenus.map(x => ({ ...x, isCustom: true })) : [];
  return [...custom, ...FAST_FOOD_MENUS.map(x => ({ ...x, isCustom: false }))];
}

function defaultMealCatByHour() {
  const h = new Date().getHours();
  if (h < 11) return 'Breakfast';
  if (h < 16) return 'Lunch';
  if (h < 21) return 'Dinner';
  return 'Snacks';
}

function parseRestaurantMenuText(rawText, defaultChain = 'My Restaurant') {
  const chainName = String(defaultChain || 'My Restaurant').trim() || 'My Restaurant';
  const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const parsed = [];
  for (const line of lines) {
    // Skip CSV header rows
    if (/^(item|name|menu|food|product)\b.*(cal|kcal|protein)/i.test(line)) continue;

    // 1. Pipe / tab / CSV delimited: Name | 450 | 32 | 40 | 14  OR  Name | 450 cal | 32g P | 40g C | 14g F
    const parts = line.includes('|') ? line.split('|').map(s => s.trim())
      : line.includes('\t') ? line.split('\t').map(s => s.trim())
      : (line.split(',').length >= 3 && /\d/.test(line.split(',')[1])) ? line.split(',').map(s => s.trim())
      : null;

    if (parts && parts.length >= 2) {
      const name = parts[0].replace(/^[-•*\d.)\s]+/, '').trim();
      const rest = parts.slice(1).join(' ');
      const calM = rest.match(/(\d+(?:\.\d+)?)\s*(?:k?cal|calories?)?/i);
      const proM = rest.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:p\b|pro(?:tein)?)/i);
      const carbM = rest.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:c\b|carb(?:s|ohydrates?)?)/i);
      const fatM = rest.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:f\b|fat)/i);
      const fibM = rest.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:fib(?:er)?)/i);

      const nums = parts.slice(1).map(p => { const m = p.match(/(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : NaN; });
      const cal = Math.round(proM || carbM || fatM ? (calM ? Number(calM[1]) : 0) : (Number.isFinite(nums[0]) ? nums[0] : 0));
      const protein = Math.round(proM ? Number(proM[1]) : (Number.isFinite(nums[1]) ? nums[1] : 0));
      const carbs = Math.round(carbM ? Number(carbM[1]) : (Number.isFinite(nums[2]) ? nums[2] : 0));
      const fat = Math.round(fatM ? Number(fatM[1]) : (Number.isFinite(nums[3]) ? nums[3] : 0));
      const fiber = Math.round(fibM ? Number(fibM[1]) : (Number.isFinite(nums[4]) ? nums[4] : 0));

      if (name && cal > 0) {
        parsed.push({ id: 'cm-' + Date.now() + '-' + parsed.length, chain: chainName, name, cal, protein, carbs, fat, fiber });
        continue;
      }
    }

    // 2. Free-text line: "Spicy Chicken Sandwich 450 kcal 28g protein 45g carbs 19g fat"
    const calM = line.match(/(\d{2,4})\s*(?:k?cal|calories?)\b/i);
    if (calM) {
      const cal = Math.round(Number(calM[1]));
      const proM = line.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:p\b|pro(?:tein)?)/i);
      const carbM = line.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:c\b|carb(?:s|ohydrates?)?)/i);
      const fatM = line.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:f\b|fat)/i);
      const fibM = line.match(/(\d+(?:\.\d+)?)\s*g?\s*(?:fib(?:er)?)/i);
      let name = line.slice(0, calM.index).replace(/[-–—:|•*\s]+$/, '').replace(/^[-•*\s]+/, '').trim();
      if (!name) name = line.replace(calM[0], '').trim().slice(0, 60);
      if (name && cal > 0) {
        parsed.push({
          id: 'cm-' + Date.now() + '-' + parsed.length,
          chain: chainName,
          name,
          cal,
          protein: proM ? Math.round(Number(proM[1])) : 0,
          carbs: carbM ? Math.round(Number(carbM[1])) : 0,
          fat: fatM ? Math.round(Number(fatM[1])) : 0,
          fiber: fibM ? Math.round(Number(fibM[1])) : 0
        });
      }
    }
  }
  return parsed;
}

function openImportMenuModal() {
  openDetailModal('Import Restaurant Menu', `
    <div class="space-y-3">
      <p class="text-xs text-muted leading-snug">Paste nutrition lines copied from any restaurant PDF/website or upload a <strong>.csv / .txt</strong> file. Saved locally for 1-tap logging.</p>
      <div class="space-y-2">
        <div>
          <label class="block text-[11px] font-semibold text-muted mb-1">Restaurant Name</label>
          <input id="im-chain-name" type="text" placeholder="e.g. Sweetgreen, Jersey Mike's, Local Spot..." class="w-full px-3 py-1.5 rounded-xl text-xs" />
        </div>
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="text-[11px] font-semibold text-muted">Paste Menu Items &amp; Macros</label>
            <label class="text-[11px] font-semibold text-accent cursor-pointer hover:underline">Upload .csv / .txt<input id="im-file-input" type="file" accept=".csv,.txt,text/csv,text/plain" class="hidden" /></label>
          </div>
          <textarea id="im-raw-text" rows="5" placeholder="Examples (one per line):&#10;Harvest Bowl | 705 cal | 45g P | 58g C | 33g F&#10;Turkey Club, 520, 34, 48, 20&#10;Grilled Chicken Salad 380 kcal 36g protein 18g carbs 14g fat" class="w-full p-2.5 rounded-xl text-xs font-mono"></textarea>
        </div>
        <div id="im-preview" class="text-[11px] text-muted"></div>
        <div class="flex justify-end gap-2 pt-1">
          <button type="button" id="im-cancel" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold surface-muted">Cancel</button>
          <button type="button" id="im-save" class="px-4 py-1.5 rounded-xl text-xs font-semibold bg-accent text-white">Import Items</button>
        </div>
      </div>
    </div>
  `);

  const chainEl = document.getElementById('im-chain-name');
  const textEl = document.getElementById('im-raw-text');
  const prevEl = document.getElementById('im-preview');

  const updatePreview = () => {
    const items = parseRestaurantMenuText(textEl?.value || '', chainEl?.value || 'My Restaurant');
    if (prevEl) {
      prevEl.innerHTML = items.length
        ? `<span class="text-sage-600 dark:text-emerald-300 font-semibold">Detected ${items.length} menu item${items.length === 1 ? '' : 's'}</span> (e.g. ${escapeHtml(items[0].name)} — ${items[0].cal} kcal, ${items[0].protein}g P)`
        : (textEl?.value?.trim() ? '<span class="text-terra-600">No items matched yet — include item name &amp; calories on each line.</span>' : '');
    }
  };
  textEl?.addEventListener('input', updatePreview);
  chainEl?.addEventListener('input', updatePreview);

  document.getElementById('im-file-input')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (chainEl && !chainEl.value.trim()) {
      chainEl.value = file.name.replace(/\.(csv|txt)$/i, '').replace(/[_-]+/g, ' ').trim();
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (textEl) textEl.value = String(reader.result || '');
      updatePreview();
    };
    reader.readAsText(file);
  });

  document.getElementById('im-cancel')?.addEventListener('click', closeDetailModal);
  document.getElementById('im-save')?.addEventListener('click', () => {
    const chain = (chainEl?.value || '').trim() || 'My Restaurant';
    const items = parseRestaurantMenuText(textEl?.value || '', chain);
    if (!items.length) {
      showToast('Paste at least 1 menu item with calories first.');
      return;
    }
    if (!Array.isArray(state.customMenus)) state.customMenus = [];
    state.customMenus = [...items, ...state.customMenus];
    state.ffChain = chain;
    saveState();
    closeDetailModal();
    render();
    const det = document.getElementById('ff-picker-details');
    if (det) det.open = true;
    showToast(`Imported ${items.length} item${items.length === 1 ? '' : 's'} for ${chain}!`);
  });
}

/* ---------------- NEURODIVERGENT EATING SUPPORT (Clinical OT & Dietetics) ---------------- */
// Grounded in Interoception (Mahler, 2016), Executive Function (Barkley, 2015),
// Sensory Food Selectivity (Cermak et al., 2010), & Stimulant Appetite Guidelines (Cortese et al., 2018).
const ND_EATING_BARRIERS = {
  overwhelmed: {
    label: 'Too Overwhelmed',
    cue: 'Decision fatigue & multi-step prep trigger freeze (Barkley, 2015). Shrink the bar to 1 zero-prep bite—eating anything breaks the inertia.',
    picks: [
      { id: 'nde-1', name: 'Ready-to-drink protein shake', cal: 160, protein: 30, tier: 1 },
      { id: 'nde-2', name: 'Cheese stick + handful of crackers', cal: 210, protein: 10, tier: 1 },
      { id: 'nde-3', name: 'Greek yogurt cup (no prep)', cal: 140, protein: 15, tier: 1 },
      { id: 'nde-4', name: 'Peanut butter spoonful + banana', cal: 290, protein: 8, tier: 1 }
    ]
  },
  no_appetite: {
    label: 'No Appetite / Meds',
    cue: 'Stimulant meds & stress blunt hunger cues (Cortese et al., 2018). Cold, liquid, or low-chew options are easiest to tolerate mechanically.',
    picks: [
      { id: 'nde-5', name: 'Cold protein shake or chocolate milk', cal: 220, protein: 24, tier: 1 },
      { id: 'nde-6', name: 'Fruit & yogurt smoothie', cal: 280, protein: 18, tier: 1 },
      { id: 'nde-7', name: 'Applesauce pouch + string cheese', cal: 150, protein: 7, tier: 1 },
      { id: 'nde-8', name: 'Broth or sippable soup cup', cal: 120, protein: 10, tier: 1 }
    ]
  },
  sensory: {
    label: 'Sensory / Texture Ick',
    cue: 'Predictable, neutral-flavor, separate-component foods lower sensory load (Cermak et al., 2010). Stick to crisp, dry, or smooth textures you trust.',
    picks: [
      { id: 'nde-9', name: 'Plain toast or bagel + butter/cream cheese', cal: 260, protein: 8, tier: 2 },
      { id: 'nde-10', name: 'Dry cereal or pretzels + milk on the side', cal: 220, protein: 9, tier: 1 },
      { id: 'nde-11', name: 'Plain rice + salted rotisserie chicken (separate)', cal: 380, protein: 32, tier: 3 },
      { id: 'nde-12', name: 'Crackers + sliced turkey (deconstructed)', cal: 240, protein: 18, tier: 2 }
    ]
  },
  starving: {
    label: 'Forgot Until Starving',
    cue: 'Interoceptive delay can make hunger hit as nausea or shakiness (Mahler, 2016). Start with fast, gentle carbs first, then add protein 10 min later.',
    picks: [
      { id: 'nde-13', name: 'Banana or crackers + sips of water (gentle bridge)', cal: 130, protein: 2, tier: 1 },
      { id: 'nde-14', name: 'Toast + peanut butter', cal: 280, protein: 10, tier: 2 },
      { id: 'nde-15', name: 'Microwaved oatmeal packet + milk', cal: 260, protein: 12, tier: 2 },
      { id: 'nde-16', name: 'Protein bar + water', cal: 220, protein: 20, tier: 1 }
    ]
  }
};

function renderMealsDiary() {
  const filt = state.fuelFilter || 'all';
  const quickList = filt === 'safe' ? LOW_DOPAMINE_MEALS : QUICK_FOODS;
  const cats = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
  const grouped = cats.map(c => ({ cat: c, items: state.meals.filter(m => normalizeMealCat(m.cat) === c) }));
  const goalKey = state.fitnessPrefs?.goalKey || 'gain_weight';
  const showBoosters = !['lose_fat', 'mobility'].includes(goalKey);

  const ndKey = ND_EATING_BARRIERS[state.ndEatBarrier] ? state.ndEatBarrier : 'overwhelmed';
  const ndBar = ND_EATING_BARRIERS[ndKey];
  const safeList = Array.isArray(state.safeFoods) ? state.safeFoods : [];

  return `
    <!-- Compact Collapsible Neurodivergent Eating Support ("Hard to Eat Right Now?") -->
    <details id="nd-eat-details" class="card border-l-4 border-l-plum-500">
      <summary class="px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer list-none select-none">
        <div class="flex items-center gap-2 min-w-0">
          <i data-lucide="heart-handshake" class="w-4 h-4 text-plum-500 shrink-0"></i>
          <span class="text-xs font-bold truncate">Hard to eat right now?</span>
          <span class="text-[11px] text-muted truncate">· Low-friction support &amp; Safe Foods</span>
        </div>
        <span class="text-[11px] font-semibold text-plum-600 dark:text-purple-300 shrink-0">Open ▾</span>
      </summary>
      <div class="px-4 pb-3.5 pt-2 border-t border-theme space-y-3">
        <!-- Barrier Selector -->
        <div class="flex flex-wrap gap-1.5">
          ${Object.entries(ND_EATING_BARRIERS).map(([k, v]) => `<button type="button" data-nd-barrier="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${ndKey === k ? 'bg-plum-500 text-white border-plum-500' : 'border-theme surface-muted text-muted'}">${escapeHtml(v.label)}</button>`).join('')}
        </div>
        <p class="text-[11px] text-muted leading-snug">${escapeHtml(ndBar.cue)}</p>

        <!-- Action Bar: Zero-Decision Pick + No-Numbers Fed Check -->
        <div class="flex flex-wrap gap-1.5">
          <button type="button" id="nd-eat-pick-one" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-plum-500 text-white">Pick 1 Zero-Prep Bite For Me</button>
          <button type="button" id="nd-eat-just-fed" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-sage-500/15 text-sage-700 dark:text-emerald-300">✓ I Ate Something (Skip Numbers)</button>
        </div>

        <!-- Low-Friction Picks for Selected Barrier -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          ${ndBar.picks.map(p => `<div class="p-2 rounded-xl surface-muted flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="font-medium truncate">${escapeHtml(p.name)}</div>
              <div class="text-[10px] text-muted">${p.cal} kcal · ${p.protein}g P · Tier ${p.tier}</div>
            </div>
            <button type="button" data-nd-log-pick="${p.id}" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent shrink-0">+ Log</button>
          </div>`).join('')}
        </div>

        <!-- Personal Safe Foods Bank -->
        <div class="pt-2 border-t border-theme space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted">My Safe / Reliable Foods (${safeList.length})</span>
            <span class="text-[10px] text-muted">Zero-guilt fallback list</span>
          </div>
          ${safeList.length ? `<div class="flex flex-wrap gap-1.5">
            ${safeList.map((sf, idx) => `<div class="inline-flex items-center rounded-full border border-theme surface-muted overflow-hidden">
              <button type="button" data-log-safe-food="${idx}" class="px-2.5 py-0.5 text-[11px] font-semibold hover:opacity-80">+ ${escapeHtml(sf.name)}${sf.cal ? ` (${sf.cal})` : ''}</button>
              <button type="button" data-del-safe-food="${idx}" class="px-1.5 py-0.5 text-[10px] text-muted hover:text-terra-500">×</button>
            </div>`).join('')}
          </div>` : `<p class="text-[11px] text-muted">Save foods you can almost always tolerate (calories optional).</p>`}
          <form id="add-safe-food-form" class="flex flex-wrap sm:flex-nowrap gap-1.5">
            <input id="sf-name" type="text" placeholder="Add a safe food (e.g. buttered toast, fairlife shake)..." class="flex-1 min-w-[150px] px-2.5 py-1 rounded-lg text-xs" required />
            <input id="sf-cal" type="number" min="0" placeholder="kcal (opt.)" class="w-24 px-2 py-1 rounded-lg text-xs" />
            <input id="sf-pro" type="number" min="0" placeholder="P g (opt.)" class="w-20 px-2 py-1 rounded-lg text-xs" />
            <button type="submit" class="px-3 py-1 rounded-lg text-xs font-semibold bg-accent text-white shrink-0">Save</button>
          </form>
        </div>
        <p class="text-[10px] text-muted leading-snug">Fed is best. If eating feels consistently hard or you're losing weight unintentionally, check in with a doctor or registered dietitian.</p>
      </div>
    </details>

    <!-- Consolidated Log Food Card (Scanner + Quick Entry + Collapsible Quick-Add) -->
    <section class="card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-bold">Log Food</h3>
        <button type="button" id="open-food-scanner" class="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-accent text-white inline-flex items-center gap-1"><i data-lucide="scan-barcode" class="w-3.5 h-3.5"></i>Scan Barcode / Search</button>
      </div>

      <form id="custom-meal-form" class="grid grid-cols-2 sm:grid-cols-6 gap-2">
        <input id="meal-name" type="text" placeholder="Food name..." class="col-span-2 px-3 py-1.5 rounded-xl text-xs" required />
        <select id="meal-cat" class="px-2.5 py-1.5 rounded-xl text-xs">
          ${cats.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <input id="meal-cal" type="number" placeholder="kcal" class="px-2.5 py-1.5 rounded-xl text-xs" min="0" required />
        <input id="meal-pro" type="number" placeholder="Protein g" class="px-2.5 py-1.5 rounded-xl text-xs" min="0" />
        <button type="submit" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-accent text-white">Log</button>
      </form>

      ${(state.savedMeals || []).length ? `
      <div class="pt-2 border-t border-theme flex flex-wrap items-center gap-1.5">
        <span class="text-[10px] font-bold uppercase text-muted mr-1">Favorites:</span>
        ${state.savedMeals.map((sm, si) => `<div class="inline-flex items-center rounded-full border border-theme surface-muted overflow-hidden"><button data-log-saved="${si}" class="px-2.5 py-0.5 text-[11px] font-semibold hover:opacity-80">★ ${escapeHtml(sm.name)} (${sm.cal})</button><button data-del-saved="${si}" class="px-1.5 py-0.5 text-[10px] text-muted hover:text-terra-500">×</button></div>`).join('')}
      </div>` : ''}

      <details class="pt-2 border-t border-theme">
        <summary class="flex items-center justify-between cursor-pointer list-none select-none text-xs font-semibold text-accent">
          <span>Quick-Add Foods${showBoosters ? ' &amp; Boosters' : ''} (${quickList.length})</span>
          <span class="text-[10px] text-muted font-normal">Tap to expand ▾</span>
        </summary>
        <div class="pt-2.5 space-y-2.5">
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-fuel-filter="all" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${filt === 'all' ? 'bg-accent-soft text-accent' : 'surface-muted text-muted'}">All Foods</button>
            <button type="button" data-fuel-filter="safe" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${filt === 'safe' ? 'bg-sage-500 text-white' : 'surface-muted text-muted'}">No-Cook / Low-Friction</button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${quickList.map(f => `<button type="button" data-qf="${f.id}" data-qf-src="${filt === 'safe' ? 'safe' : 'std'}" class="px-2.5 py-1 rounded-full text-[11px] font-medium border border-theme surface-muted hover:opacity-80">+ ${escapeHtml(f.name)} <span class="text-muted">(${f.cal} · ${f.protein}g P)</span></button>`).join('')}
          </div>
          ${showBoosters ? `
          <div class="pt-2 border-t border-theme">
            <div class="text-[10px] font-bold uppercase text-muted mb-1.5">Calorie-Dense Boosters</div>
            <div class="flex flex-wrap gap-1.5">
              ${CALORIE_BOOSTERS.map(b => `<button type="button" data-booster="${b.id}" class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-warm-500/15 text-warm-600 dark:text-amber-300 hover:opacity-85">+ ${escapeHtml(b.name)} (+${b.cal})</button>`).join('')}
            </div>
          </div>` : ''}
        </div>
      </details>

      <!-- Collapsible Fast Food & Restaurant Picker + Menu Importer -->
      ${(() => {
        const allItems = getAllRestaurantItems();
        const totals = getMealsTotals();
        const targets = getMacroTargets();
        const calLeft = Math.max(0, targets.cal - totals.cal);
        const goalKey = state.fitnessPrefs?.goalKey || 'build_muscle';
        const selChain = state.ffChain || 'all';
        const fitOnly = !!state.ffFitOnly;
        const q = (state.ffQuery || '').trim().toLowerCase();

        const chains = Array.from(new Set(allItems.map(x => x.chain)));
        const customCount = (state.customMenus || []).length;
        const fitsToday = (it) => (calLeft >= 150 ? it.cal <= calLeft + 100 : it.cal <= targets.cal * 0.45);

        let list = allItems.filter(it => {
          if (selChain === 'custom') return it.isCustom;
          if (selChain !== 'all' && it.chain !== selChain) return false;
          if (fitOnly && !fitsToday(it)) return false;
          if (q && !(it.name.toLowerCase().includes(q) || it.chain.toLowerCase().includes(q))) return false;
          return true;
        });

        // Sort by goal relevance: higher protein density for cuts/muscle, higher total cal+pro for gain
        list = list.slice().sort((a, b) => {
          if (goalKey === 'gain_weight') return (b.cal + b.protein * 10) - (a.cal + a.protein * 10);
          return (b.protein / Math.max(100, b.cal)) - (a.protein / Math.max(100, a.cal));
        });

        return `<details id="ff-picker-details" class="pt-2 border-t border-theme">
          <summary class="flex items-center justify-between cursor-pointer list-none select-none text-xs font-semibold text-accent">
            <span class="flex items-center gap-1.5"><i data-lucide="store" class="w-3.5 h-3.5"></i>Fast Food &amp; Restaurant Picker (${allItems.length})</span>
            <span class="text-[10px] text-muted font-normal">FDA data + Import ▾</span>
          </summary>
          <div class="pt-2.5 space-y-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <select id="ff-chain-sel" class="px-2.5 py-1 rounded-lg text-xs font-semibold flex-1 min-w-[130px]">
                <option value="all" ${selChain === 'all' ? 'selected' : ''}>All Chains (${allItems.length})</option>
                ${customCount ? `<option value="custom" ${selChain === 'custom' ? 'selected' : ''}>My Imported Menus (${customCount})</option>` : ''}
                ${chains.map(c => `<option value="${escapeHtml(c)}" ${selChain === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
              <button type="button" id="ff-fit-toggle" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${fitOnly ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted text-muted'}">${fitOnly ? '✓ ' : ''}Fits Today (${calLeft} kcal)</button>
              <button type="button" id="open-import-menu" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent">+ Import Menu</button>
            </div>
            <input id="ff-search" type="text" value="${escapeHtml(state.ffQuery || '')}" placeholder="Filter items (e.g. grilled, bowl, wrap, egg)..." class="w-full px-2.5 py-1.5 rounded-lg text-xs" />
            <div class="space-y-1.5 max-h-56 overflow-y-auto">
              ${list.length === 0 ? `<p class="text-xs text-muted text-center py-3">No items match — clear filters or tap <strong>+ Import Menu</strong>.</p>` : list.slice(0, 30).map(it => {
                const fits = fitsToday(it);
                return `<div class="p-2 rounded-xl surface-muted flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-accent-soft text-accent shrink-0">${escapeHtml(it.chain)}</span>
                      ${fits ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sage-500/15 text-sage-700 dark:text-emerald-300 shrink-0">Fits</span>` : ''}
                      <span class="font-medium truncate">${escapeHtml(it.name)}</span>
                    </div>
                    <div class="text-[10px] text-muted mt-0.5 tabular-nums">${it.cal} kcal · <strong>${it.protein}g P</strong> · ${it.carbs || 0}g C · ${it.fat || 0}g F</div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-log-ff="${escapeHtml(it.id)}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent text-white">+ Log</button>
                    ${it.isCustom ? `<button type="button" data-del-cm="${escapeHtml(it.id)}" class="p-1 text-muted hover:text-terra-500" title="Remove imported item"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>` : ''}
                  </div>
                </div>`;
              }).join('')}
            </div>
          </div>
        </details>`;
      })()}
    </section>

    <!-- Compact Today's Diary -->
    <section class="card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-bold">Today's Diary (${state.meals.length})</h3>
        ${(state.yesterdayMeals || []).length ? `<button type="button" id="dup-yesterday" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold surface-muted hover:opacity-80">Duplicate Yesterday (${state.yesterdayMeals.length})</button>` : ''}
      </div>
      ${state.meals.length === 0 ? `<div class="p-3 rounded-xl surface-muted text-center text-xs text-muted">No meals logged yet today — use <strong>Scan Barcode</strong>, log above, or expand Quick-Add.</div>` : `
        <div class="space-y-3">
          ${grouped.filter(g => g.items.length).map(g => `
            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-muted mb-1">${g.cat}</div>
              <div class="divide-y divide-slate-200/70 dark:divide-slate-700/60 border border-theme rounded-xl px-3">
                ${g.items.map(m => `<div class="py-2 flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0">
                    <div class="font-medium truncate">${escapeHtml(m.name)}</div>
                    <div class="text-[10px] text-muted">${m.time || ''}${m.carbs || m.fat ? ` · ${m.carbs || 0}g C · ${m.fat || 0}g F` : ''}</div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="font-semibold tabular-nums">${m.cal} kcal · ${m.protein}g P</span>
                    <button type="button" data-fav-meal="${m.id}" title="Save to favorites" class="text-muted hover:text-amber-500"><i data-lucide="star" class="w-3.5 h-3.5"></i></button>
                    <button type="button" data-edit-meal="${m.id}" title="Edit meal" class="text-muted hover:text-accent"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                    <button type="button" data-del-meal="${m.id}" title="Delete" class="text-muted hover:text-terra-500"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>
                  </div>
                </div>`).join('')}
              </div>
            </div>`).join('')}
        </div>`}
    </section>`;
}

function renderMealsRecipes() {
  const allRecipes = [...RECIPES.map(r => ({ ...r, isCustom: false })), ...(state.customRecipes || []).map(r => ({ ...r, isCustom: true }))];
  return `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <p class="text-xs text-muted">${allRecipes.length} recipes (${(state.customRecipes || []).length} custom)</p>
        <button id="btn-add-recipe" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent text-white flex items-center gap-1.5"><i data-lucide="plus" class="w-3.5 h-3.5"></i>Add Recipe</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${allRecipes.map((r, i) => `
        <div class="card p-5 flex flex-col">
          <div class="flex justify-between gap-2 mb-1.5"><h3 class="text-base font-bold">${escapeHtml(r.title)}</h3><span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-warm-500/15 text-warm-600 shrink-0">${escapeHtml(r.tag)}</span></div>
          <p class="text-xs text-muted mb-3">${r.cal} kcal · ${r.protein}g P${r.carbs ? ` · ${r.carbs}g C` : ''}</p>
          <div class="flex flex-wrap gap-1.5 mb-4 flex-1">${(r.ingredients || []).map(ing => `<span class="text-[11px] px-2 py-0.5 rounded-lg surface-muted">${escapeHtml(ing)}</span>`).join('')}</div>
          <div class="flex gap-2">
            <button data-view-rc="${i}" class="px-3 py-2 rounded-xl text-xs font-semibold surface-muted">Steps</button>
            <button data-log-rc="${i}" class="flex-1 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Log</button>
            <button data-shop-rc="${i}" class="flex-1 py-2 rounded-xl text-xs font-semibold surface-muted">+ Groceries</button>
            ${r.isCustom ? `<button data-del-rc="${escapeHtml(r.id)}" title="Delete custom recipe" class="px-2.5 py-2 rounded-xl text-xs text-muted hover:text-terra-500 surface-muted"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
          </div>
        </div>`).join('')}
      </div>
    </div>`;
}

function renderMealsGroceries() {
  const aisles = ['Produce', 'Protein', 'Dairy', 'Pantry', 'Snacks', 'Other'];
  const grouped = aisles.map(a => ({ aisle: a, items: state.groceries.filter(g => (aisles.includes(g.aisle) ? g.aisle : guessAisle(g.name)) === a) })).filter(g => g.items.length);
  const checkedCount = state.groceries.filter(g => g.done).length;
  return `
    <section class="card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-bold">Smart Grocery List (${state.groceries.length})</h3>
        <div class="flex gap-2">
          <button id="copy-groc" class="px-3 py-1.5 rounded-lg text-[11px] font-semibold surface-muted">Copy List</button>
          ${checkedCount ? `<button id="clear-checked-groc" class="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-terra-500/15 text-terra-600">Clear Checked (${checkedCount})</button>` : ''}
        </div>
      </div>
      <form id="add-groc-form" class="flex gap-2">
        <input id="groc-name" type="text" placeholder="Add grocery item (auto-sorted by aisle)..." class="flex-1 px-3 py-2 rounded-xl text-sm" required />
        <button type="submit" class="px-4 py-2 rounded-xl text-sm font-semibold bg-accent text-white">Add</button>
      </form>
      ${grouped.length === 0 ? `<p class="text-sm text-muted">Your grocery list is empty.</p>` : grouped.map(grp => `
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-muted mb-1.5">${grp.aisle}</div>
          <div class="space-y-1.5">${grp.items.map(g => `<div class="flex items-center gap-3 p-2.5 rounded-xl surface-muted"><input type="checkbox" data-tg="${g.id}" ${g.done ? 'checked' : ''} class="rounded" /><span class="flex-1 text-sm ${g.done ? 'line-through text-muted' : 'font-medium'}">${escapeHtml(g.name)}</span><button data-dg="${g.id}" class="text-muted hover:text-terra-500"><i data-lucide="x" class="w-4 h-4"></i></button></div>`).join('')}</div>
        </div>`).join('')}
    </section>`;
}

function renderMealsPrefs() {
  const t = getMacroTargets();
  const auto = state.nutritionAutoSync !== false;
  const gKey = state.fitnessPrefs?.goalKey || 'gain_weight';
  return `<section class="card p-5 max-w-lg space-y-4">
    <h3 class="text-base font-bold">Nutrition Goals &amp; Flexibility</h3>
    <label class="flex items-start gap-2.5 p-3 rounded-xl surface-muted cursor-pointer">
      <input id="nut-auto-sync" type="checkbox" ${auto ? 'checked' : ''} class="mt-0.5 rounded" />
      <span class="text-xs leading-snug">
        <strong class="block">Auto-calculate from Body Goals</strong>
        <span class="text-muted">Automatically updates calories, protein, carbs, fat &amp; fiber from your Body Goal, current weight${t.weightLb ? ` (${t.weightLb} lb)` : ''}, training days, age &amp; activity.</span>
      </span>
    </label>
    <div>
      <label class="block text-xs font-semibold text-muted mb-1">Body Goal</label>
      <select id="nut-body-goal" class="w-full px-3 py-2 rounded-xl text-sm">
        ${Object.entries(BODY_GOALS).map(([k, v]) => `<option value="${k}" ${gKey === k ? 'selected' : ''}>${escapeHtml(v.label)}</option>`).join('')}
      </select>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div><label class="block text-xs font-semibold text-muted mb-1">Current Weight (lb)</label><input id="nut-cur-wt" type="number" step="0.5" min="60" max="500" value="${escapeHtml(state.fitnessPrefs?.currentWeightLb || t.weightLb || '')}" placeholder="e.g. 155" class="w-full px-3 py-2 rounded-xl text-sm" /></div>
      <div><label class="block text-xs font-semibold text-muted mb-1">Goal Weight (lb)</label><input id="nut-target-wt" type="number" step="0.5" min="60" max="500" value="${escapeHtml(state.fitnessPrefs?.targetWeightLb || '')}" placeholder="e.g. 145" class="w-full px-3 py-2 rounded-xl text-sm" /></div>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div><label class="block text-xs font-semibold text-muted mb-1">Daily Calories${auto ? ' (auto)' : ''}</label><input id="nut-cal" type="number" value="${t.cal}" ${auto ? 'disabled' : ''} class="w-full px-3 py-2 rounded-xl text-sm ${auto ? 'opacity-70' : ''}" /></div>
      <div><label class="block text-xs font-semibold text-muted mb-1">Daily Protein g${auto ? ' (auto)' : ''}</label><input id="nut-pro" type="number" value="${t.protein}" ${auto ? 'disabled' : ''} class="w-full px-3 py-2 rounded-xl text-sm ${auto ? 'opacity-70' : ''}" /></div>
    </div>
    ${(() => {
      const mp = getRelevantMacrosForGoal(gKey);
      const mapLbl = { cal: `${t.cal} kcal`, protein: `${t.protein}g protein`, carbs: `${t.carbs}g carbs`, fat: `${t.fat}g fat`, fiber: `${t.fiber}g fiber` };
      return `<div class="p-3 rounded-xl surface-muted text-xs text-muted space-y-1.5">
        <div>Active macros for this goal: <strong class="text-slate-700 dark:text-slate-200">${mp.all.map(k => mapLbl[k]).join(' · ')}</strong></div>
        <div class="text-[11px]">${escapeHtml(mp.why)}</div>
        <label class="inline-flex items-center gap-1.5 text-[11px] pt-1 cursor-pointer"><input id="nut-show-all-macros" type="checkbox" ${state.showAllMacros ? 'checked' : ''} class="rounded" /><span>Show all 5 macros instead</span></label>
      </div>`;
    })()}
    <div><label class="block text-xs font-semibold text-muted mb-1">Food Notes / Preferences</label><textarea id="nut-notes" rows="2" class="w-full px-3 py-2 rounded-xl text-sm">${escapeHtml(state.dietaryNotes)}</textarea></div>
    <p class="text-[11px] text-muted">Health note: Targets focus on energy, strength, and flexibility. Avoid setting calories below ~1,200–1,500 kcal/day without guidance from a clinician or registered dietitian.</p>
    <button id="save-nut-prefs" class="px-5 py-2 rounded-xl text-sm font-semibold bg-accent text-white">Save Preferences</button>
  </section>`;
}

/* ---------------- ACCURATE BARCODE FOOD SCANNER (Open Food Facts) ---------------- */
let scannerStream = null;
let scannerTimer = null;
let zxingReader = null;

function stopFoodScannerCamera() {
  if (scannerTimer) { clearInterval(scannerTimer); scannerTimer = null; }
  if (zxingReader) {
    try { zxingReader.reset(); } catch (e) {}
    zxingReader = null;
  }
  if (scannerStream) {
    try { scannerStream.getTracks().forEach(t => t.stop()); } catch (e) {}
    scannerStream = null;
  }
}

function loadZxingFallback() {
  if (window.ZXing?.BrowserMultiFormatReader) return Promise.resolve(window.ZXing);
  return new Promise((resolve, reject) => {
    const existing = document.getElementById('zxing-lib-script');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.ZXing));
      existing.addEventListener('error', () => reject(new Error('Could not load scanner library')));
      return;
    }
    const s = document.createElement('script');
    s.id = 'zxing-lib-script';
    s.src = 'https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js';
    s.async = true;
    s.onload = () => window.ZXing?.BrowserMultiFormatReader ? resolve(window.ZXing) : reject(new Error('Scanner library unavailable'));
    s.onerror = () => reject(new Error('Offline — type barcode digits or food name above'));
    document.head.appendChild(s);
  });
}

function normalizeOFFProduct(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  const hasServing = Number(n['energy-kcal_serving']) > 0;
  const baseCal = hasServing ? Number(n['energy-kcal_serving']) : (Number(n['energy-kcal_100g']) || Number(n['energy-kcal']) || 0);
  const basePro = hasServing ? Number(n.proteins_serving || 0) : Number(n.proteins_100g || n.proteins || 0);
  const baseCarbs = hasServing ? Number(n.carbohydrates_serving || 0) : Number(n.carbohydrates_100g || n.carbohydrates || 0);
  const baseFat = hasServing ? Number(n.fat_serving || 0) : Number(n.fat_100g || n.fat || 0);
  const baseFiber = hasServing ? Number(n.fiber_serving || 0) : Number(n.fiber_100g || n.fiber || 0);
  const name = [p.brands ? String(p.brands).split(',')[0].trim() : '', p.product_name || p.product_name_en || ''].filter(Boolean).join(' ') || 'Scanned Food';
  return {
    code: p.code || '',
    name: name.slice(0, 80),
    serving: p.serving_size || (hasServing ? '1 serving' : '100g'),
    cal: Math.round(baseCal),
    protein: Math.round(basePro * 10) / 10,
    carbs: Math.round(baseCarbs * 10) / 10,
    fat: Math.round(baseFat * 10) / 10,
    fiber: Math.round(baseFiber * 10) / 10,
    img: p.image_small_url || p.image_front_small_url || ''
  };
}

async function lookupBarcodeOFF(code) {
  const clean = String(code || '').replace(/[^0-9]/g, '');
  if (clean.length < 6) return { ok: false, msg: 'Enter a valid barcode (6+ digits).' };
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json`);
    const data = await res.json();
    if (data && data.status === 1 && data.product) {
      return { ok: true, item: normalizeOFFProduct(data.product) };
    }
    return { ok: false, msg: `No label found for barcode ${clean}. Try Name Search below.` };
  } catch (e) {
    return { ok: false, msg: 'Lookup failed — check your internet connection.' };
  }
}

async function searchFoodOFF(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return { ok: false, msg: 'Type at least 2 characters.' };
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=6`;
    const res = await fetch(url);
    const data = await res.json();
    const items = (data?.products || []).map(normalizeOFFProduct).filter(x => x && x.name && (x.cal > 0 || x.protein > 0));
    if (!items.length) return { ok: false, msg: 'No matches found. Try a shorter name or brand.' };
    return { ok: true, items };
  } catch (e) {
    return { ok: false, msg: 'Search failed — check your internet connection.' };
  }
}

function renderScannerResultPanel(item) {
  if (!item) return '';
  return `
    <div id="fs-selected-card" class="p-3.5 rounded-xl surface-muted space-y-3 border border-theme">
      <div class="flex items-start gap-3">
        ${item.img ? `<img src="${escapeHtml(item.img)}" alt="" class="w-12 h-12 rounded-lg object-cover bg-white shrink-0" />` : `<div class="w-12 h-12 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0"><i data-lucide="package" class="w-5 h-5"></i></div>`}
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold leading-tight">${escapeHtml(item.name)}</div>
          <div class="text-[11px] text-muted mt-0.5">Per ${escapeHtml(item.serving)} · <span id="fs-macro-preview">${item.cal} kcal · ${item.protein}g P · ${item.carbs}g C · ${item.fat}g F</span></div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[10px] font-bold uppercase text-muted mb-1">Servings</label>
          <div class="flex items-center gap-1">
            ${[0.5, 1, 1.5, 2].map(mult => `<button type="button" data-fs-mult="${mult}" class="px-2 py-1 rounded-lg text-[11px] font-semibold ${mult === 1 ? 'bg-accent text-white' : 'bg-white/60 dark:bg-slate-800 text-muted'}">${mult}×</button>`).join('')}
            <input id="fs-servings" type="number" step="0.25" min="0.25" max="20" value="1" class="w-14 px-1.5 py-1 rounded-lg text-xs text-center" />
          </div>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-muted mb-1">Meal Slot</label>
          <select id="fs-cat" class="w-full px-2.5 py-1.5 rounded-lg text-xs">
            ${['Breakfast', 'Lunch', 'Dinner', 'Snacks'].map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="flex gap-2">
        <button type="button" id="fs-log-btn" class="flex-1 py-2 rounded-xl text-xs font-semibold bg-sage-500 text-white">+ Log Meal</button>
        <button type="button" id="fs-fav-btn" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent-soft text-accent">★ Save</button>
      </div>
    </div>`;
}

function openFoodScannerModal() {
  stopFoodScannerCamera();
  let selectedItem = null;
  let supportsDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window;

  openDetailModal('Food Scanner (Verified Labels)', `
    <div class="space-y-3">
      <div class="flex gap-1.5">
        <button type="button" id="fs-cam-toggle" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-accent text-white inline-flex items-center gap-1.5"><i data-lucide="camera" class="w-3.5 h-3.5"></i>Start Camera Scan</button>
        <button type="button" id="fs-cam-stop" class="hidden px-3 py-1.5 rounded-xl text-xs font-semibold bg-terra-500/15 text-terra-600">Stop Camera</button>
      </div>
      <div id="fs-cam-wrap" class="hidden relative rounded-xl overflow-hidden bg-slate-900 aspect-video flex items-center justify-center">
        <video id="fs-video" autoplay playsinline muted class="w-full h-full object-cover"></video>
        <div class="absolute inset-x-8 top-1/2 -translate-y-1/2 h-16 border-2 border-emerald-400/90 rounded-lg pointer-events-none"></div>
      </div>
      <form id="fs-lookup-form" class="flex gap-2">
        <input id="fs-query" type="text" placeholder="Enter barcode # or food name (e.g. Chobani Greek yogurt)..." class="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs" required />
        <button type="submit" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent text-white shrink-0">Lookup</button>
      </form>
      ${typeof navigator !== 'undefined' && navigator.onLine === false ? `<div class="p-2.5 rounded-xl bg-warm-500/15 text-warm-600 dark:text-amber-300 text-[11px] font-semibold">You appear offline — barcode &amp; name lookup needs an internet connection. You can still log manually in Diary.</div>` : ''}
      <div id="fs-status" class="text-[11px] text-muted">Uses Open Food Facts label data for accurate packaged-food calories &amp; macros.</div>
      <div id="fs-results" class="space-y-2 max-h-60 overflow-y-auto"></div>
      <div id="fs-selected-wrap"></div>
    </div>
  `);

  const statusEl = document.getElementById('fs-status');
  const resultsEl = document.getElementById('fs-results');
  const selectedWrap = document.getElementById('fs-selected-wrap');
  const setStatus = (msg, isErr = false) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = isErr ? 'text-[11px] text-terra-600 font-medium' : 'text-[11px] text-muted';
  };

  const selectItem = (item) => {
    selectedItem = item;
    if (selectedWrap) selectedWrap.innerHTML = renderScannerResultPanel(item);
    if (window.lucide?.createIcons) window.lucide.createIcons();
    const updatePreview = () => {
      const mult = Math.max(0.25, Number(document.getElementById('fs-servings')?.value) || 1);
      const pv = document.getElementById('fs-macro-preview');
      if (pv) pv.textContent = `${Math.round(item.cal * mult)} kcal · ${Math.round(item.protein * mult * 10) / 10}g P · ${Math.round(item.carbs * mult * 10) / 10}g C · ${Math.round(item.fat * mult * 10) / 10}g F`;
    };
    document.getElementById('fs-servings')?.addEventListener('input', updatePreview);
    document.querySelectorAll('[data-fs-mult]').forEach(b => b.addEventListener('click', () => {
      const inp = document.getElementById('fs-servings');
      if (inp) inp.value = b.dataset.fsMult;
      updatePreview();
    }));
    document.getElementById('fs-log-btn')?.addEventListener('click', () => {
      const mult = Math.max(0.25, Number(document.getElementById('fs-servings')?.value) || 1);
      const cat = document.getElementById('fs-cat')?.value || 'Snacks';
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      state.meals.unshift({
        id: 'm-' + Date.now(),
        name: mult === 1 ? item.name : `${item.name} (${mult}×)`,
        cal: Math.round(item.cal * mult),
        protein: Math.round(item.protein * mult),
        carbs: Math.round(item.carbs * mult),
        fat: Math.round(item.fat * mult),
        fiber: Math.round(item.fiber * mult),
        cat,
        time: timeStr
      });
      stopFoodScannerCamera();
      closeDetailModal();
      addXP(5, `Logged ${item.name}!`);
      render();
    });
    document.getElementById('fs-fav-btn')?.addEventListener('click', () => {
      if (!Array.isArray(state.savedMeals)) state.savedMeals = [];
      state.savedMeals.unshift({ name: item.name, cal: item.cal, protein: Math.round(item.protein), carbs: Math.round(item.carbs), fat: Math.round(item.fat), fiber: Math.round(item.fiber) });
      saveState();
      showToast(`Saved "${item.name}" to Favorites!`);
    });
  };

  const runLookup = async (raw) => {
    const q = String(raw || '').trim();
    if (!q) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatus('Offline — reconnect to look up barcodes or product names.', true);
      return;
    }
    const isBarcode = /^[0-9]{6,14}$/.test(q.replace(/\s+/g, ''));
    resultsEl.innerHTML = '';
    setStatus(isBarcode ? `Looking up barcode ${q}...` : `Searching "${q}"...`);
    if (isBarcode) {
      const res = await lookupBarcodeOFF(q);
      if (res.ok) { setStatus(`Matched exact label for ${q}!`); selectItem(res.item); }
      else setStatus(res.msg, true);
    } else {
      const res = await searchFoodOFF(q);
      if (res.ok) {
        setStatus(`Found ${res.items.length} verified match${res.items.length > 1 ? 'es' : ''} — tap one to log.`);
        resultsEl.innerHTML = res.items.map((it, idx) => `
          <button type="button" data-fs-pick="${idx}" class="w-full text-left p-2.5 rounded-xl surface-muted hover:opacity-85 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-bold truncate">${escapeHtml(it.name)}</div>
              <div class="text-[10px] text-muted">${escapeHtml(it.serving)}</div>
            </div>
            <div class="text-[11px] font-semibold text-right shrink-0">
              <div>${it.cal} kcal</div>
              <div class="text-sage-600">${it.protein}g P</div>
            </div>
          </button>`).join('');
        document.querySelectorAll('[data-fs-pick]').forEach(btn => btn.addEventListener('click', () => {
          const picked = res.items[Number(btn.dataset.fsPick)];
          if (picked) selectItem(picked);
        }));
      } else {
        setStatus(res.msg, true);
      }
    }
  };

  document.getElementById('fs-lookup-form')?.addEventListener('submit', e => {
    e.preventDefault();
    runLookup(document.getElementById('fs-query')?.value || '');
  });

  document.getElementById('fs-cam-toggle')?.addEventListener('click', async () => {
    const vid = document.getElementById('fs-video');
    const wrap = document.getElementById('fs-cam-wrap');
    const stopBtn = document.getElementById('fs-cam-stop');
    const onDetected = (code) => {
      stopFoodScannerCamera();
      wrap?.classList.add('hidden');
      stopBtn?.classList.add('hidden');
      const inp = document.getElementById('fs-query');
      if (inp) inp.value = code;
      runLookup(code);
    };
    try {
      if (supportsDetector) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
        scannerStream = stream;
        if (vid) { vid.srcObject = stream; vid.play?.().catch(() => {}); }
        wrap?.classList.remove('hidden');
        stopBtn?.classList.remove('hidden');
        setStatus('Point camera at any product barcode...');
        const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
        scannerTimer = setInterval(async () => {
          if (!vid || vid.readyState < 2) return;
          try {
            const codes = await detector.detect(vid);
            if (codes && codes.length && codes[0].rawValue) onDetected(codes[0].rawValue);
          } catch (e) {}
        }, 450);
      } else {
        setStatus('Loading iOS/Safari barcode scanner...');
        const ZX = await loadZxingFallback();
        wrap?.classList.remove('hidden');
        stopBtn?.classList.remove('hidden');
        setStatus('Point camera at any product barcode...');
        zxingReader = new ZX.BrowserMultiFormatReader();
        await zxingReader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, 'fs-video', (result) => {
          if (result && result.getText) onDetected(result.getText());
        });
      }
    } catch (e) {
      stopFoodScannerCamera();
      wrap?.classList.add('hidden');
      stopBtn?.classList.add('hidden');
      setStatus('Camera unavailable or offline — enter barcode or food name manually.', true);
    }
  });

  document.getElementById('fs-cam-stop')?.addEventListener('click', () => {
    stopFoodScannerCamera();
    document.getElementById('fs-cam-wrap')?.classList.add('hidden');
    document.getElementById('fs-cam-stop')?.classList.add('hidden');
    setStatus('Camera stopped.');
  });

  // Camera cleanup is handled automatically inside closeDetailModal().
}

function bindMeals() {
  document.getElementById('open-food-scanner')?.addEventListener('click', openFoodScannerModal);
  document.getElementById('open-import-menu')?.addEventListener('click', openImportMenuModal);
  // Neurodivergent Eating Support handlers
  document.querySelectorAll('[data-nd-barrier]').forEach(b => b.addEventListener('click', () => {
    state.ndEatBarrier = b.dataset.ndBarrier; saveState(); render();
    const det = document.getElementById('nd-eat-details'); if (det) det.open = true;
  }));
  document.getElementById('nd-eat-just-fed')?.addEventListener('click', () => {
    state.bodyCheck.fed = true;
    addXP(5, 'Nourished yourself — fed is best!');
    render();
  });
  document.getElementById('nd-eat-pick-one')?.addEventListener('click', () => {
    const bar = ND_EATING_BARRIERS[state.ndEatBarrier] || ND_EATING_BARRIERS.overwhelmed;
    const pool = [...(state.safeFoods || []).map(sf => ({ name: sf.name, cal: sf.cal || 0, protein: sf.protein || 0 })), ...bar.picks];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return;
    openDetailModal('Just This One Thing', `
      <div class="space-y-3 text-center py-2">
        <p class="text-xs text-muted">Skip the whole decision. Just grab this one low-friction option:</p>
        <div class="p-4 rounded-2xl bg-plum-500/10 border border-plum-500/30">
          <div class="text-base font-bold">${escapeHtml(pick.name)}</div>
          ${pick.cal ? `<div class="text-xs text-muted mt-1">${pick.cal} kcal · ${pick.protein || 0}g protein</div>` : '<div class="text-xs text-muted mt-1">From your Safe Foods list</div>'}
        </div>
        <div class="flex justify-center gap-2 pt-1">
          <button type="button" id="nd-pick-log-now" class="px-4 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Log It &amp; Mark Fed</button>
          <button type="button" id="nd-pick-close" class="px-4 py-2 rounded-xl text-xs font-semibold surface-muted">Close</button>
        </div>
      </div>
    `);
    document.getElementById('nd-pick-close')?.addEventListener('click', closeDetailModal);
    document.getElementById('nd-pick-log-now')?.addEventListener('click', () => {
      if (pick.cal > 0) {
        state.meals.unshift({ id: 'm-' + Date.now(), name: pick.name, cal: pick.cal, protein: pick.protein || 0, carbs: 0, fat: 0, fiber: 0, cat: defaultMealCatByHour(), time: nowTime() });
      }
      state.bodyCheck.fed = true;
      addXP(6, `Fed: ${pick.name}`);
      closeDetailModal();
      render();
    });
  });
  document.querySelectorAll('[data-nd-log-pick]').forEach(b => b.addEventListener('click', () => {
    const allPicks = Object.values(ND_EATING_BARRIERS).flatMap(v => v.picks);
    const p = allPicks.find(x => x.id === b.dataset.ndLogPick);
    if (!p) return;
    state.meals.unshift({ id: 'm-' + Date.now(), name: p.name, cal: p.cal, protein: p.protein, carbs: 0, fat: 0, fiber: 0, cat: defaultMealCatByHour(), time: nowTime() });
    state.bodyCheck.fed = true; addXP(5, `Logged ${p.name}`); render();
    const det = document.getElementById('nd-eat-details'); if (det) det.open = true;
  }));
  document.getElementById('add-safe-food-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const name = (document.getElementById('sf-name')?.value || '').trim();
    if (!name) return;
    if (!Array.isArray(state.safeFoods)) state.safeFoods = [];
    state.safeFoods.unshift({
      name,
      cal: Number(document.getElementById('sf-cal')?.value) || 0,
      protein: Number(document.getElementById('sf-pro')?.value) || 0
    });
    saveState(); render();
    const det = document.getElementById('nd-eat-details'); if (det) det.open = true;
    showToast(`Saved "${name}" to your Safe Foods!`);
  });
  document.querySelectorAll('[data-log-safe-food]').forEach(b => b.addEventListener('click', () => {
    const sf = (state.safeFoods || [])[Number(b.dataset.logSafeFood)];
    if (!sf) return;
    if (sf.cal > 0) {
      state.meals.unshift({ id: 'm-' + Date.now(), name: sf.name, cal: sf.cal, protein: sf.protein || 0, carbs: 0, fat: 0, fiber: 0, cat: defaultMealCatByHour(), time: nowTime() });
    }
    state.bodyCheck.fed = true; addXP(5, `Fed: ${sf.name}`); render();
    const det = document.getElementById('nd-eat-details'); if (det) det.open = true;
  }));
  document.querySelectorAll('[data-del-safe-food]').forEach(b => b.addEventListener('click', () => {
    state.safeFoods.splice(Number(b.dataset.delSafeFood), 1); saveState(); render();
    const det = document.getElementById('nd-eat-details'); if (det) det.open = true;
  }));
  document.getElementById('ff-chain-sel')?.addEventListener('change', e => {
    state.ffChain = e.target.value || 'all'; saveState(); render();
    const det = document.getElementById('ff-picker-details'); if (det) det.open = true;
  });
  document.getElementById('ff-fit-toggle')?.addEventListener('click', () => {
    state.ffFitOnly = !state.ffFitOnly; saveState(); render();
    const det = document.getElementById('ff-picker-details'); if (det) det.open = true;
  });
  document.getElementById('ff-search')?.addEventListener('input', e => {
    state.ffQuery = e.target.value || ''; saveState();
    const pos = e.target.selectionStart;
    render();
    const det = document.getElementById('ff-picker-details'); if (det) det.open = true;
    const inp = document.getElementById('ff-search');
    if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (_) {} }
  });
  document.querySelectorAll('[data-log-ff]').forEach(b => b.addEventListener('click', () => {
    const it = getAllRestaurantItems().find(x => x.id === b.dataset.logFf);
    if (!it) return;
    state.meals.unshift({
      id: 'm-' + Date.now(),
      name: `${it.chain}: ${it.name}`,
      cal: it.cal, protein: it.protein, carbs: it.carbs || 0, fat: it.fat || 0, fiber: it.fiber || 0,
      cat: defaultMealCatByHour(),
      time: nowTime()
    });
    state.bodyCheck.fed = true; addXP(5, `Logged ${it.chain}`); render();
    const det = document.getElementById('ff-picker-details'); if (det) det.open = true;
  }));
  document.querySelectorAll('[data-del-cm]').forEach(b => b.addEventListener('click', () => {
    state.customMenus = (state.customMenus || []).filter(x => x.id !== b.dataset.delCm);
    saveState(); render();
    const det = document.getElementById('ff-picker-details'); if (det) det.open = true;
    showToast('Removed imported menu item.');
  }));
  bindAppleHealthHandlers('food');
  const allRecipes = () => [...RECIPES.map(r => ({ ...r, isCustom: false })), ...(state.customRecipes || []).map(r => ({ ...r, isCustom: true }))];
  const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  document.querySelectorAll('[data-meals-sub]').forEach(b => b.addEventListener('click', () => { state.mealsSub = b.dataset.mealsSub; saveState(); render(); }));
  document.querySelectorAll('[data-fuel-filter]').forEach(b => b.addEventListener('click', () => { state.fuelFilter = b.dataset.fuelFilter; saveState(); render(); }));

  document.querySelectorAll('[data-qf]').forEach(b => b.addEventListener('click', () => {
    const src = b.dataset.qfSrc === 'safe' ? LOW_DOPAMINE_MEALS : QUICK_FOODS;
    const f = src.find(x => x.id === b.dataset.qf);
    if (f) {
      state.meals.unshift({ id: 'm-' + Date.now(), name: f.name, cal: f.cal, protein: f.protein, carbs: f.carbs || 0, fat: f.fat || 0, fiber: f.fiber || 0, cat: normalizeMealCat(f.cat), time: nowTime() });
      state.bodyCheck.fed = true; addXP(5, `Logged ${f.name}`); render();
    }
  }));

  document.querySelectorAll('[data-booster]').forEach(b => b.addEventListener('click', () => {
    const item = CALORIE_BOOSTERS.find(x => x.id === b.dataset.booster);
    if (item) {
      state.meals.unshift({ id: 'm-' + Date.now(), name: item.name, cal: item.cal, protein: item.protein, carbs: item.carbs, fat: item.fat, fiber: item.fiber, cat: 'Snacks', time: nowTime() });
      state.bodyCheck.fed = true; addXP(4, `Added ${item.name}`); render();
    }
  }));

  document.querySelectorAll('[data-log-saved]').forEach(b => b.addEventListener('click', () => {
    const sm = (state.savedMeals || [])[Number(b.dataset.logSaved)];
    if (sm) {
      state.meals.unshift({ id: 'm-' + Date.now(), ...sm, time: nowTime() });
      state.bodyCheck.fed = true; addXP(5, `Logged ${sm.name}`); render();
    }
  }));
  document.querySelectorAll('[data-del-saved]').forEach(b => b.addEventListener('click', () => {
    state.savedMeals.splice(Number(b.dataset.delSaved), 1); saveState(); render();
  }));

  document.getElementById('custom-meal-form')?.addEventListener('submit', e => {
    e.preventDefault();
    state.meals.unshift({
      id: 'm-' + Date.now(),
      name: document.getElementById('meal-name').value.trim(),
      cal: Number(document.getElementById('meal-cal').value) || 0,
      protein: Number(document.getElementById('meal-pro').value) || 0,
      carbs: 0, fat: 0, fiber: 0,
      cat: document.getElementById('meal-cat')?.value || 'Snacks',
      time: nowTime()
    });
    state.bodyCheck.fed = true; addXP(5, 'Meal logged'); render();
  });

  document.getElementById('dup-yesterday')?.addEventListener('click', () => {
    (state.yesterdayMeals || []).forEach((ym, i) => {
      state.meals.unshift({ id: 'm-' + Date.now() + '-' + i, ...ym, time: nowTime() });
    });
    state.bodyCheck.fed = true; addXP(6, 'Duplicated yesterday\'s meals'); render();
  });

  document.querySelectorAll('[data-fav-meal]').forEach(b => b.addEventListener('click', () => {
    const m = state.meals.find(x => x.id === b.dataset.favMeal);
    if (!m) return;
    if (!Array.isArray(state.savedMeals)) state.savedMeals = [];
    if (state.savedMeals.some(sm => sm.name.toLowerCase() === m.name.toLowerCase())) { showToast('Already in Favorites.'); return; }
    state.savedMeals.unshift({ name: m.name, cal: m.cal, protein: m.protein, carbs: m.carbs || 0, fat: m.fat || 0, fiber: m.fiber || 0, cat: m.cat || 'Snacks' });
    saveState(); showToast(`Saved "${m.name}" to Favorites.`); render();
  }));

  document.querySelectorAll('[data-edit-meal]').forEach(b => b.addEventListener('click', () => {
    const m = state.meals.find(x => x.id === b.dataset.editMeal);
    if (!m) return;
    openDetailModal('Edit Meal', `
      <form id="edit-meal-form" class="space-y-3">
        <input id="em-name" type="text" value="${escapeHtml(m.name)}" class="w-full px-3 py-2 rounded-xl text-sm" required />
        <div class="grid grid-cols-2 gap-2">
          <input id="em-cal" type="number" value="${m.cal}" placeholder="Calories" class="px-3 py-2 rounded-xl text-sm" required />
          <input id="em-pro" type="number" value="${m.protein}" placeholder="Protein g" class="px-3 py-2 rounded-xl text-sm" />
        </div>
        <div class="grid grid-cols-3 gap-2">
          <input id="em-carb" type="number" value="${m.carbs || 0}" placeholder="Carbs g" class="px-3 py-2 rounded-xl text-sm" />
          <input id="em-fat" type="number" value="${m.fat || 0}" placeholder="Fat g" class="px-3 py-2 rounded-xl text-sm" />
          <input id="em-fib" type="number" value="${m.fiber || 0}" placeholder="Fiber g" class="px-3 py-2 rounded-xl text-sm" />
        </div>
        <select id="em-cat" class="w-full px-3 py-2 rounded-xl text-sm">
          ${['Breakfast', 'Lunch', 'Dinner', 'Snacks'].map(c => `<option value="${c}" ${normalizeMealCat(m.cat) === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
        <button type="submit" class="w-full py-2 rounded-xl text-sm font-semibold bg-accent text-white">Save Changes</button>
      </form>`);
    document.getElementById('edit-meal-form')?.addEventListener('submit', ev => {
      ev.preventDefault();
      m.name = document.getElementById('em-name').value.trim();
      m.cal = Number(document.getElementById('em-cal').value) || 0;
      m.protein = Number(document.getElementById('em-pro').value) || 0;
      m.carbs = Number(document.getElementById('em-carb').value) || 0;
      m.fat = Number(document.getElementById('em-fat').value) || 0;
      m.fiber = Number(document.getElementById('em-fib').value) || 0;
      m.cat = document.getElementById('em-cat').value;
      closeDetailModal(); saveState(); showToast('Meal updated.'); render();
    });
  }));

  document.querySelectorAll('[data-del-meal]').forEach(b => b.addEventListener('click', () => {
    const idx = state.meals.findIndex(x => x.id === b.dataset.delMeal);
    const removed = idx >= 0 ? state.meals[idx] : null;
    state.meals = state.meals.filter(x => x.id !== b.dataset.delMeal);
    saveState();
    showToast('Meal removed.', removed ? () => { state.meals.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  }));

  document.getElementById('btn-add-recipe')?.addEventListener('click', () => {
    openDetailModal('Add Custom Recipe', `
      <form id="add-rc-form" class="space-y-3">
        <input id="rc-title" type="text" placeholder="Recipe title..." class="w-full px-3 py-2 rounded-xl text-sm" required />
        <div class="grid grid-cols-3 gap-2">
          <input id="rc-tag" type="text" placeholder="Tag (e.g. Fast)" value="Custom" class="px-3 py-2 rounded-xl text-sm" />
          <input id="rc-cal" type="number" placeholder="Calories" class="px-3 py-2 rounded-xl text-sm" required />
          <input id="rc-pro" type="number" placeholder="Protein g" class="px-3 py-2 rounded-xl text-sm" required />
        </div>
        <input id="rc-ing" type="text" placeholder="Ingredients (comma-separated)..." class="w-full px-3 py-2 rounded-xl text-sm" required />
        <textarea id="rc-steps" rows="2" placeholder="Quick steps..." class="w-full px-3 py-2 rounded-xl text-sm"></textarea>
        <button type="submit" class="w-full py-2 rounded-xl text-sm font-semibold bg-accent text-white">Save Recipe</button>
      </form>`);
    document.getElementById('add-rc-form')?.addEventListener('submit', ev => {
      ev.preventDefault();
      if (!Array.isArray(state.customRecipes)) state.customRecipes = [];
      state.customRecipes.unshift({
        id: 'crc-' + Date.now(),
        title: document.getElementById('rc-title').value.trim(),
        tag: document.getElementById('rc-tag').value.trim() || 'Custom',
        cal: Number(document.getElementById('rc-cal').value) || 0,
        protein: Number(document.getElementById('rc-pro').value) || 0,
        ingredients: document.getElementById('rc-ing').value.split(',').map(s => s.trim()).filter(Boolean),
        steps: document.getElementById('rc-steps').value.trim() || 'Combine and enjoy.'
      });
      closeDetailModal(); saveState(); showToast('Custom recipe saved.'); render();
    });
  });

  document.querySelectorAll('[data-view-rc]').forEach(b => b.addEventListener('click', () => {
    const r = allRecipes()[Number(b.dataset.viewRc)]; if (!r) return;
    openDetailModal(r.title, `<p class="text-xs text-muted mb-3">${r.cal} kcal · ${r.protein}g protein</p><h4 class="text-xs font-bold uppercase mb-1">Ingredients</h4><ul class="list-disc pl-5 text-sm mb-3 space-y-1">${(r.ingredients || []).map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul><h4 class="text-xs font-bold uppercase mb-1">Quick Steps</h4><p class="text-sm text-muted">${escapeHtml(r.steps)}</p>`);
  }));
  document.querySelectorAll('[data-log-rc]').forEach(b => b.addEventListener('click', () => {
    const r = allRecipes()[Number(b.dataset.logRc)]; if (!r) return;
    state.meals.unshift({ id: 'm-' + Date.now(), name: r.title, cal: r.cal, protein: r.protein, carbs: r.carbs || 0, fat: r.fat || 0, fiber: r.fiber || 0, cat: normalizeMealCat(r.tag), time: nowTime() });
    state.mealsSub = 'diary'; state.bodyCheck.fed = true; addXP(8, `Logged ${r.title}`); render();
  }));
  document.querySelectorAll('[data-shop-rc]').forEach(b => b.addEventListener('click', () => {
    const r = allRecipes()[Number(b.dataset.shopRc)]; if (!r) return;
    (r.ingredients || []).forEach((ing, i) => {
      if (!state.groceries.some(g => g.name.toLowerCase() === ing.toLowerCase())) {
        state.groceries.unshift({ id: 'g-' + Date.now() + '-' + i, name: ing, aisle: guessAisle(ing), done: false });
      }
    });
    saveState(); showToast('Added ingredients sorted by aisle.');
  }));
  document.querySelectorAll('[data-del-rc]').forEach(b => b.addEventListener('click', () => {
    state.customRecipes = (state.customRecipes || []).filter(r => r.id !== b.dataset.delRc); saveState(); render();
  }));

  document.getElementById('add-groc-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('groc-name')?.value.trim();
    if (!name) { showToast('Enter an item name.'); return; }
    state.groceries.unshift({ id: 'g-' + Date.now(), name, aisle: guessAisle(name), done: false });
    saveState(); render();
  });
  document.getElementById('clear-checked-groc')?.addEventListener('click', () => {
    state.groceries = state.groceries.filter(g => !g.done); saveState(); render();
  });
  document.getElementById('copy-groc')?.addEventListener('click', async () => {
    const txt = state.groceries.filter(g => !g.done).map(g => `- ${g.name} (${guessAisle(g.name)})`).join('\n');
    try { await navigator.clipboard.writeText(txt || 'Grocery list is empty.'); showToast('Copied grocery list.'); }
    catch { showToast('Copy blocked — select items manually.'); }
  });
  document.querySelectorAll('[data-tg]').forEach(cb => cb.addEventListener('change', () => { const g = state.groceries.find(x => x.id === cb.dataset.tg); if (g) { g.done = cb.checked; saveState(); render(); } }));
  document.querySelectorAll('[data-dg]').forEach(b => b.addEventListener('click', () => { state.groceries = state.groceries.filter(x => x.id !== b.dataset.dg); saveState(); render(); }));
  document.getElementById('nut-show-all-macros')?.addEventListener('change', e => {
    state.showAllMacros = !!e.target.checked;
    saveState(); render();
  });
  document.getElementById('nut-auto-sync')?.addEventListener('change', e => {
    state.nutritionAutoSync = !!e.target.checked;
    if (state.nutritionAutoSync) syncNutritionFromBodyGoals();
    saveState();
    showToast(state.nutritionAutoSync ? 'Nutrition targets synced to Body Goals.' : 'Manual nutrition override enabled.');
    render();
  });
  document.getElementById('nut-body-goal')?.addEventListener('change', e => {
    const gk = e.target.value;
    if (BODY_GOALS[gk]) {
      state.fitnessPrefs.goalKey = gk;
      state.fitnessPrefs.goal = BODY_GOALS[gk].label;
      if (state.nutritionAutoSync !== false) syncNutritionFromBodyGoals();
      saveState();
      showToast(`Body goal updated to ${BODY_GOALS[gk].label} — nutrition recalculated!`);
      render();
    }
  });
  document.getElementById('nut-cur-wt')?.addEventListener('change', e => {
    const w = Number(e.target.value);
    state.fitnessPrefs.currentWeightLb = (w >= 60 && w <= 500) ? w : '';
    syncNutritionFromBodyGoals();
    saveState(); render();
  });
  document.getElementById('nut-target-wt')?.addEventListener('change', e => {
    const tw = Number(e.target.value);
    state.fitnessPrefs.targetWeightLb = (tw >= 60 && tw <= 500) ? tw : '';
    saveState(); showToast(tw >= 60 && tw <= 500 ? `Goal weight set to ${tw} lb.` : 'Goal weight cleared.'); render();
  });
  document.getElementById('save-nut-prefs')?.addEventListener('click', () => {
    const cw = Number(document.getElementById('nut-cur-wt')?.value);
    if (cw >= 60 && cw <= 500) state.fitnessPrefs.currentWeightLb = cw;
    const tw = Number(document.getElementById('nut-target-wt')?.value);
    state.fitnessPrefs.targetWeightLb = (tw >= 60 && tw <= 500) ? tw : '';
    const auto = !!document.getElementById('nut-auto-sync')?.checked;
    state.nutritionAutoSync = auto;
    if (auto) {
      syncNutritionFromBodyGoals();
    } else {
      const calInput = Number(document.getElementById('nut-cal')?.value) || 2000;
      state.calorieGoal = calInput;
      state.proteinGoal = Number(document.getElementById('nut-pro')?.value) || 120;
      if (calInput < 1200) showToast('Saved — heads up: targets under ~1,200 kcal should be guided by a clinician.');
    }
    state.dietaryNotes = document.getElementById('nut-notes').value.trim();
    saveState();
    showToast('Nutrition preferences saved.');
    render();
  });
}

/* -------------------------------- WORKOUT -------------------------------- */
function viewWorkout() {
  let sub = state.workoutSub || 'session';
  if (sub === 'prefs' || sub === 'rehab') sub = 'setup';
  if (sub === 'tools' || sub === '61225' || sub === 'stretch') sub = 'session';
  return `
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">Workouts</h2>
          <p class="text-xs text-muted">Calm, step-by-step sessions tailored to your goal &amp; gym.</p>
        </div>
        ${subTabs([['session', 'Workout'], ['body', 'Body'], ['setup', 'Setup']], sub, 'data-wk-sub')}
      </div>
      ${sub === 'session' ? renderWkSession()
        : sub === 'body' ? renderWkBody()
        : renderWkPrefs()}
    </div>`;
}

function renderWkSession() {
  const totalSets = state.currentWorkout.reduce((s, ex) => s + ensureCheckoffs(ex).length, 0);
  const doneSets = state.currentWorkout.reduce((s, ex) => s + ensureCheckoffs(ex).filter(Boolean).length, 0);
  const pct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
  const preset = WORKOUT_PRESETS[state.workoutPreset] || WORKOUT_PRESETS.full_body;
  const gSpec = getGoalSpec();
  const gymLabel = (GYM_PROFILES[state.fitnessPrefs.gymKey || 'home_bodyweight'] || GYM_PROFILES.home_bodyweight).label;
  const matchedWarmups = getWarmupsForWorkout(state.currentWorkout);
  const doneWu = matchedWarmups.filter(w => state.warmupCheckoffs[w.id]).length;
  const showControls = !!state.wkControlsOpen;
  const openEx = state.wkOpenEx || {};

  return `
    <!-- Inline Rest Timer (only appears while resting) -->
    ${state.restTimer.running ? `
      <div class="card px-4 py-2.5 flex items-center justify-between gap-3 border-l-4 border-l-warm-500">
        <div class="flex items-center gap-2 text-sm font-semibold">
          <i data-lucide="timer" class="w-4 h-4 text-warm-500"></i>
          <span>Rest: <span id="rest-timer-secs" class="tabular-nums text-warm-600 dark:text-amber-300">${state.restTimer.secondsLeft}s</span></span>
        </div>
        <div class="flex items-center gap-1">
          ${[45, 60, 90, 120, 180].map(sec => `<button data-rest-set="${sec}" class="px-2 py-1 rounded-lg text-[11px] font-semibold surface-muted">${sec}s</button>`).join('')}
          <button id="rest-stop" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-terra-500/15 text-terra-600">Skip</button>
        </div>
      </div>
    ` : ''}

    <!-- Minimal Summary Header Card -->
    <section class="card p-4 space-y-3">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="text-base font-bold truncate">${escapeHtml(gSpec.label)}</h3>
          <p class="text-xs text-muted mt-0.5 truncate">${escapeHtml(preset.label)}${(state.fitnessPrefs.focusAreas || []).length ? ` · Focus: ${escapeHtml(state.fitnessPrefs.focusAreas.join(', '))}` : ''} · ${escapeHtml(gymLabel)} · ${state.currentWorkout.length} moves</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          <button type="button" id="regen-wk" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold surface-muted hover:opacity-85" title="Shuffle new workout">Shuffle</button>
          <button type="button" id="restart-wk" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold surface-muted hover:opacity-85" title="Reset checkoffs &amp; logs">Reset</button>
          <button type="button" id="toggle-wk-controls" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold surface-muted flex items-center gap-1">${showControls ? 'Hide' : 'Adjust'}<i data-lucide="${showControls ? 'chevron-up' : 'sliders-horizontal'}" class="w-3.5 h-3.5"></i></button>
          <button type="button" id="finish-wk" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sage-500 text-white">Finish</button>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <div class="progress-bar-track h-1.5 flex-1"><div class="h-full bg-sage-500 rounded-full transition-all" style="width:${pct}%"></div></div>
        <span class="text-[11px] font-semibold text-muted tabular-nums shrink-0">${doneSets}/${totalSets} sets</span>
      </div>

      <!-- Hidden by default to keep screen calm -->
      ${showControls ? `
        <div class="pt-3 border-t border-theme space-y-2.5">
          <div class="flex flex-wrap items-center gap-2">
            <select id="wk-gym-select" class="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl text-xs font-semibold">
              ${Object.entries(GYM_PROFILES).map(([k, v]) => `<option value="${k}" ${(state.fitnessPrefs.gymKey || 'home_bodyweight') === k ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
            <select id="wk-preset-select" class="flex-1 min-w-[150px] px-3 py-1.5 rounded-xl text-xs font-semibold">
              ${Object.entries(WORKOUT_PRESETS).map(([k, v]) => `<option value="${k}" ${state.workoutPreset === k ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1">
              ${['Ready', 'Low Battery', 'Stiff', 'Wired'].map(m => `<button data-wk-mood="${m}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${state.workoutCheckinMood === m ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted'}">${m}</button>`).join('')}
            </div>
            <div class="flex gap-1.5">
              <button id="btn-mvm" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-warm-500/15 text-warm-600">5-Min</button>
              <button id="btn-rest-day" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sage-500/15 text-sage-600">Rest Day</button>
              <button id="btn-61225-modal" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold surface-muted">6-12-25</button>

              <button id="go-wk-setup" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent">Edit Goals</button>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Integrated Smart Trainer Insight (only shows when actionable) -->
      ${(() => {
        const ins = getWorkoutReadinessInsight();
        if (!ins) return '';
        return `<div class="pt-2.5 border-t border-theme flex items-center justify-between gap-2.5">
          <div class="text-xs text-muted min-w-0"><strong class="text-slate-800 dark:text-slate-100">Coach:</strong> ${escapeHtml(ins.text)}</div>
          ${ins.cta && ins.action !== 'none' ? `<button type="button" data-coach-action="${escapeHtml(ins.action)}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent shrink-0">${escapeHtml(ins.cta)}</button>` : ''}
        </div>`;
      })()}
    </section>

    <!-- Guided Single-Card RAMP Warm-Up Runner (no logging clutter) -->
    ${(() => {
      const totalWu = matchedWarmups.length;
      const active = !!state.wkWarmupActive && totalWu > 0;
      const idx = Math.max(0, Math.min(totalWu - 1, Number(state.wkWarmupIdx) || 0));
      const cur = matchedWarmups[idx] || matchedWarmups[0];
      const allWuDone = doneWu >= totalWu && totalWu > 0;
      const wuPct = totalWu ? Math.round(((idx + (allWuDone ? 1 : 0)) / totalWu) * 100) : 0;

      if (!active) {
        return `<section class="card px-4 py-3 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-bold flex items-center gap-2"><i data-lucide="flame" class="w-3.5 h-3.5 text-warm-500"></i>Warm-Up (RAMP · ${totalWu} steps)</div>
            <div class="text-[11px] text-muted mt-0.5">${allWuDone ? 'All warm-up steps complete ✓' : `${doneWu}/${totalWu} done · one card at a time`}</div>
          </div>
          <button type="button" id="wu-start-btn" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold ${allWuDone ? 'surface-muted text-muted' : 'bg-warm-500 text-white'} shrink-0">${allWuDone ? 'Replay' : doneWu > 0 ? 'Resume' : 'Start'}</button>
        </section>`;
      }

      return `<section class="card p-5 space-y-4 border-l-4 border-l-warm-500">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="font-bold uppercase tracking-wider text-warm-600 dark:text-amber-300">Step ${idx + 1} of ${totalWu} · ${escapeHtml(cur.phase || 'Prep')}</span>
          <button type="button" id="wu-close-btn" class="text-muted font-semibold hover:opacity-80">Close</button>
        </div>
        <div class="progress-bar-track h-1.5"><div class="h-full bg-warm-500 rounded-full transition-all" style="width:${Math.min(100, Math.round(((idx + 1) / totalWu) * 100))}%"></div></div>

        <div class="text-center space-y-2.5 py-1">
          <div class="flex justify-center scale-125 my-2">${renderMoveSVG(cur.fig)}</div>
          <div class="pt-1">
            <h4 class="text-base font-bold">${escapeHtml(cur.name)}</h4>
            <span class="inline-block mt-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-warm-500/15 text-warm-600 dark:text-amber-300">${escapeHtml(cur.time)}</span>
          </div>
          <p class="text-xs text-muted max-w-sm mx-auto leading-relaxed">${escapeHtml(cur.desc)}</p>
          <a href="${getFormVideoUrl(cur.name, 'warmup')}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-accent-soft text-accent hover:opacity-85"><i data-lucide="play-circle" class="w-3.5 h-3.5"></i>Watch Form Demo</a>
        </div>

        <div class="flex items-center gap-2 pt-2 border-t border-theme">
          <button type="button" id="wu-prev-btn" class="px-4 py-2 rounded-xl text-xs font-semibold surface-muted ${idx === 0 ? 'opacity-40 pointer-events-none' : ''}">Back</button>
          <button type="button" id="wu-next-btn" data-wu-cur="${cur.id}" data-wu-last="${idx === totalWu - 1 ? '1' : '0'}" class="flex-1 py-2 rounded-xl text-xs font-semibold bg-sage-500 text-white">${idx === totalWu - 1 ? 'Finish Warm-Up ✓' : 'Done &amp; Next →'}</button>
        </div>
      </section>`;
    })()}

    <!-- Clean Minimal Exercise List -->
    <div class="space-y-3">
      ${state.currentWorkout.map((ex, i) => {
        const checks = ensureCheckoffs(ex);
        const logs = ensureSetLogs(ex);
        const uni = isUnilateralExercise(ex);
        const lastLog = getLastSetLogSummary(ex);
        const fig = getMoveFigKey(ex);
        const smartRec = getSmartExRecommendation(ex);
        const isExpanded = !!openEx[ex.id];
        const allDone = checks.every(Boolean);
        const timed = isTimedExercise(ex);
        const dispReps = getDisplayReps(ex);
        const tTotal = (exTimer.exId === ex.id && exTimer.total) ? exTimer.total : getTimedSeconds(ex);
        const tLeft = (exTimer.exId === ex.id && exTimer.secondsLeft > 0) ? exTimer.secondsLeft : tTotal;
        const tRunning = exTimer.running && exTimer.exId === ex.id;
        const tPct = Math.max(0, Math.round((tLeft / Math.max(1, tTotal)) * 100));
        return `<div class="card p-3.5 sm:p-4 ${allDone ? 'border-sage-500/50 bg-sage-500/5' : ''} space-y-3">
          <div class="flex items-center gap-3">
            ${renderMoveSVG(fig)}
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-sm font-bold truncate ${allDone ? 'text-muted line-through' : ''}">${i + 1}. ${escapeHtml(ex.name)}</h4>
                <div class="flex items-center gap-1 shrink-0">
                  ${uni ? `<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-warm-500/15 text-warm-600 dark:text-amber-300">L / R</span>` : ''}
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent">${ex.group}</span>
                </div>
              </div>
              <p class="text-xs text-muted mt-0.5">${checks.length} × ${escapeHtml(dispReps)} · ${escapeHtml(gSpec.rir)} · ${gSpec.restSecs}s rest${smartRec ? ` · <span class="${smartRec.action === 'up' ? 'text-sage-600 dark:text-emerald-300 font-semibold' : 'text-accent font-medium'}">${escapeHtml(smartRec.label)}</span>` : lastLog ? ` · <span class="text-sage-600 dark:text-emerald-300 font-medium">${escapeHtml(lastLog)}</span>` : ''}</p>
              <div class="flex flex-wrap items-center gap-2 mt-1.5">
                <a href="${getFormVideoUrl(ex.name, 'exercise')}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-semibold text-accent hover:underline inline-flex items-center gap-1"><i data-lucide="play-circle" class="w-3 h-3"></i>Form</a>
                <span class="text-muted text-[10px]">·</span>
                <button data-swap-ex="${i}" class="text-[11px] font-semibold text-muted hover:text-slate-800 dark:hover:text-slate-100">Swap</button>
                <span class="text-muted text-[10px]">·</span>
                <button data-ex-expand="${ex.id}" class="text-[11px] font-semibold text-muted hover:text-slate-800 dark:hover:text-slate-100">${isExpanded ? 'Hide log' : 'Cue &amp; log'}</button>
                <span class="text-muted text-[10px]">·</span>
                <button data-remove-ex="${i}" class="text-[11px] font-semibold text-muted hover:text-terra-600">Remove</button>
              </div>
            </div>
          </div>
          ${timed ? `
            <div class="p-2.5 rounded-xl surface-muted border border-theme space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <i data-lucide="timer" class="w-4 h-4 text-accent shrink-0"></i>
                  <span class="text-[11px] font-semibold text-muted">Hold Timer</span>
                  <span id="ex-timer-secs-${ex.id}" class="text-sm font-bold tabular-nums ${tRunning ? 'text-accent' : ''}">${formatHoldTime(tLeft)}</span>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-ex-timer-adj="${ex.id}" data-delta="-10" class="px-2 py-1 rounded-lg text-[10px] font-semibold surface-muted border border-theme hover:opacity-80">-10s</button>
                  <button type="button" data-ex-timer-adj="${ex.id}" data-delta="10" class="px-2 py-1 rounded-lg text-[10px] font-semibold surface-muted border border-theme hover:opacity-80">+10s</button>
                  <button type="button" data-ex-timer-toggle="${ex.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold ${tRunning ? 'bg-warm-500 text-white' : 'bg-accent text-white'}">${tRunning ? 'Pause' : 'Start'}</button>
                  <button type="button" data-ex-timer-reset="${ex.id}" class="px-2 py-1 rounded-lg text-[10px] font-semibold surface-muted border border-theme hover:opacity-80">Reset</button>
                </div>
              </div>
              <div class="progress-bar-track h-1.5"><div id="ex-timer-bar-${ex.id}" class="h-full bg-accent rounded-full transition-all" style="width:${tPct}%"></div></div>
            </div>
          ` : ''}
          <div class="flex gap-1.5">${checks.map((c, si) => `<button data-ex="${ex.id}" data-set="${si}" class="flex-1 py-2 rounded-lg text-xs font-semibold border transition ${c ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted hover:opacity-85'}">${c ? '✓' : `Set ${si + 1}`}</button>`).join('')}</div>
          ${isExpanded ? `
            <div class="pt-2.5 border-t border-theme space-y-2.5">
              <p class="text-xs text-muted leading-snug">${escapeHtml(ex.cue || 'Move smoothly with steady breathing.')}</p>
              ${smartRec ? `<div class="flex items-center justify-between gap-2 p-2 rounded-lg surface-muted text-[11px]">
                <div class="min-w-0">
                  <span class="font-semibold">${escapeHtml(smartRec.label)}</span>
                  <span class="text-muted"> — ${escapeHtml(smartRec.reason)}${smartRec.asym ? ' Match L/R reps starting on your weaker side.' : ''}</span>
                  ${smartRec.pr ? `<span class="text-muted"> (PR: ${smartRec.pr.w ? smartRec.pr.w + ' lb × ' : ''}${smartRec.pr.r})</span>` : ''}
                </div>
                ${smartRec.weight ? `<button type="button" data-apply-rec="${ex.id}" data-rec-w="${escapeHtml(smartRec.weight)}" class="px-2 py-1 rounded-md text-[10px] font-semibold bg-accent text-white shrink-0">Apply</button>` : ''}
              </div>` : ''}
              <div class="space-y-1.5">
                ${(() => {
                  const bwLb = getCurrentBodyWeightLb();
                  return bwLb ? `<div class="flex items-center justify-between text-[10px] text-muted px-0.5">
                    <span>${ex.equipment === 'bodyweight' ? `Bodyweight auto-filled (${escapeHtml(bwLb)} lb)` : 'Weight log'}</span>
                    <button type="button" data-fill-bw="${ex.id}" class="px-2 py-0.5 rounded-full font-semibold bg-accent-soft text-accent hover:opacity-85">Use BW (${escapeHtml(bwLb)} lb)</button>
                  </div>` : '';
                })()}
                ${uni ? `
                  <div class="grid grid-cols-[28px_1fr_1fr_30px] gap-1.5 text-[10px] font-bold uppercase text-muted px-0.5">
                    <span>Set</span><span>Left (lb × ${timed ? 'sec' : 'reps'})</span><span>Right (lb × ${timed ? 'sec' : 'reps'})</span><span></span>
                  </div>
                  ${logs.map((sl, si) => `
                    <div class="grid grid-cols-[28px_1fr_1fr_30px] gap-1.5 items-center">
                      <span class="text-[11px] font-bold text-muted tabular-nums">S${si + 1}</span>
                      <div class="flex items-center gap-1">
                        <input type="text" inputmode="decimal" data-sl-ex="${ex.id}" data-sl-set="${si}" data-sl-f="lw" value="${escapeHtml(sl.lw || '')}" placeholder="lb" class="w-1/2 px-2 py-1.5 rounded-lg text-xs tabular-nums text-center" />
                        <input type="text" inputmode="numeric" data-sl-ex="${ex.id}" data-sl-set="${si}" data-sl-f="lr" value="${escapeHtml(sl.lr || '')}" placeholder="reps" class="w-1/2 px-2 py-1.5 rounded-lg text-xs tabular-nums text-center" />
                      </div>
                      <div class="flex items-center gap-1">
                        <input type="text" inputmode="decimal" data-sl-ex="${ex.id}" data-sl-set="${si}" data-sl-f="rw" value="${escapeHtml(sl.rw || '')}" placeholder="lb" class="w-1/2 px-2 py-1.5 rounded-lg text-xs tabular-nums text-center" />
                        <input type="text" inputmode="numeric" data-sl-ex="${ex.id}" data-sl-set="${si}" data-sl-f="rr" value="${escapeHtml(sl.rr || '')}" placeholder="reps" class="w-1/2 px-2 py-1.5 rounded-lg text-xs tabular-nums text-center" />
                      </div>
                      <button type="button" data-ex="${ex.id}" data-set="${si}" class="h-7 w-7 rounded-lg text-xs font-bold border ${checks[si] ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted text-muted'}">✓</button>
                    </div>
                  `).join('')}
                ` : `
                  <div class="grid grid-cols-[28px_1fr_1fr_30px] gap-1.5 text-[10px] font-bold uppercase text-muted px-0.5">
                    <span>Set</span><span>Weight (lb)</span><span>${timed ? 'Sec' : 'Reps'}</span><span></span>
                  </div>
                  ${logs.map((sl, si) => `
                    <div class="grid grid-cols-[28px_1fr_1fr_30px] gap-1.5 items-center">
                      <span class="text-[11px] font-bold text-muted tabular-nums">S${si + 1}</span>
                      <input type="text" inputmode="decimal" data-sl-ex="${ex.id}" data-sl-set="${si}" data-sl-f="w" value="${escapeHtml(sl.w || '')}" placeholder="lb or BW" class="w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums" />
                      <input type="text" inputmode="numeric" data-sl-ex="${ex.id}" data-sl-set="${si}" data-sl-f="r" value="${escapeHtml(sl.r || '')}" placeholder="${timed ? 'sec' : 'reps'}" class="w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums" />
                      <button type="button" data-ex="${ex.id}" data-set="${si}" class="h-7 w-7 rounded-lg text-xs font-bold border ${checks[si] ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted text-muted'}">✓</button>
                    </div>
                  `).join('')}
                `}
              </div>
              <input data-ex-note="${ex.id}" type="text" value="${escapeHtml(state.exerciseNotes[ex.id] || '')}" placeholder="Optional note (e.g. felt easy, bump +5 lb)..." class="w-full px-3 py-1.5 rounded-lg text-xs" />
              <p class="text-[10px] text-muted italic">Normal muscle burn = dull fatigue. Sharp or pinching joint pain = stop &amp; tap Swap or Rehab.</p>
            </div>
          ` : ''}
        </div>`;
      }).join('')}
      ${state.currentWorkout.length === 0 ? `<div class="card p-5 text-center space-y-2"><p class="text-sm font-semibold">No exercises in today's session</p><p class="text-xs text-muted">Add a move below or tap Shuffle for a fresh workout.</p></div>` : ''}
      <button type="button" id="btn-add-ex" class="w-full py-2.5 rounded-xl border border-dashed border-theme text-xs font-semibold text-muted hover:text-accent hover:border-calm-500/50 surface-muted/40 transition flex items-center justify-center gap-1.5">
        <i data-lucide="plus" class="w-3.5 h-3.5"></i>Add Exercise (Library or Custom)
      </button>
    </div>

    <!-- Integrated Post-Workout Cooldown Stretch (one card at a time when started) -->
    ${state.wkStretchOpen ? `
      <section class="card p-5 space-y-4 border-l-4 border-l-sage-500">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold uppercase tracking-wider text-sage-600 dark:text-emerald-300">Cooldown Stretch · ${state.stretchIdx + 1} of ${STRETCH_MOVES.length}</span>
          <button type="button" id="st-close" class="text-muted font-semibold hover:opacity-80">Close</button>
        </div>
        ${(() => {
          const cur = STRETCH_MOVES[state.stretchIdx] || STRETCH_MOVES[0];
          const disp = state.stretchSecLeft > 0 ? state.stretchSecLeft : cur.secs;
          const spct = Math.max(0, Math.round((disp / cur.secs) * 100));
          return `
            <div class="text-center space-y-2">
              <div class="flex justify-center">${renderMoveSVG(cur.fig)}</div>
              <h4 class="text-base font-bold">${escapeHtml(cur.name)}</h4>
              <p class="text-xs text-muted max-w-sm mx-auto">${escapeHtml(cur.desc)}</p>
              <a href="${getFormVideoUrl(cur.name, 'stretch')}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-accent-soft text-accent hover:opacity-85"><i data-lucide="play-circle" class="w-3 h-3"></i>Watch Form Demo</a>
              <div id="stretch-timer-disp" class="text-3xl font-bold tabular-nums text-sage-600 dark:text-emerald-300 pt-1">${disp}s</div>
              <div class="progress-bar-track h-1.5"><div id="stretch-timer-bar" class="h-full bg-sage-500 rounded-full transition-all" style="width:${spct}%"></div></div>
              <div class="flex items-center justify-center gap-2 pt-2">
                <button id="st-prev" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold surface-muted">Back</button>
                <button id="st-toggle" class="px-5 py-1.5 rounded-xl text-xs font-semibold bg-sage-500 text-white">${state.stretchRunning ? 'Pause' : 'Start'}</button>
                <button id="st-next" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold surface-muted">Next</button>
              </div>
            </div>`;
        })()}
      </section>
    ` : `
      <section class="card px-4 py-3 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-bold flex items-center gap-2"><i data-lucide="wind" class="w-3.5 h-3.5 text-sage-500"></i>Cooldown Stretch (${STRETCH_MOVES.length} steps)</div>
          <div class="text-[11px] text-muted mt-0.5">Optional post-workout static holds · one card at a time</div>
        </div>
        <button type="button" id="st-open-btn" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sage-500/15 text-sage-600 dark:text-emerald-300 shrink-0">Start</button>
      </section>
    `}

    <!-- Collapsible Goal Details & Safety (out of the way) -->
    <details class="card">
      <summary class="px-4 py-3 flex items-center justify-between cursor-pointer list-none select-none text-xs font-semibold text-muted">
        <span>Goal prescription, progression &amp; safety</span>
        <i data-lucide="info" class="w-3.5 h-3.5"></i>
      </summary>
      <div class="px-4 pb-4 space-y-1.5 text-[11px] text-muted">
        <p><strong class="text-slate-700 dark:text-slate-200">Dose:</strong> ${escapeHtml(gSpec.sessionVolNote)}</p>
        <p><strong class="text-slate-700 dark:text-slate-200">Load:</strong> ${escapeHtml(gSpec.load)} · <strong class="text-slate-700 dark:text-slate-200">Weekly target:</strong> ${escapeHtml(gSpec.weeklySets)}</p>
        <p><strong class="text-slate-700 dark:text-slate-200">Progression:</strong> ${escapeHtml(gSpec.progression)}</p>
        <p><strong class="text-slate-700 dark:text-slate-200">Recovery:</strong> Allow ~48 hrs between heavy sessions on the same muscle group, and take a lighter deload week every 4–6 weeks.</p>
        <p class="pt-1">Stop immediately for sharp joint pain, dizziness, or chest pain. Check with a clinician/PT if training around an injury.</p>
      </div>
    </details>

    ${state.workoutHistory.length ? `
      <details class="card">
        <summary class="px-4 py-3 flex items-center justify-between cursor-pointer list-none select-none text-xs font-semibold text-muted">
          <span>Recent workouts (${state.workoutHistory.length})</span>
        </summary>
        <div class="px-4 pb-4 space-y-1.5">${state.workoutHistory.slice(0, 5).map(wh => `<div class="flex justify-between text-xs p-2 rounded-lg surface-muted"><span class="font-medium">${escapeHtml(wh.title)} (${wh.sets} sets)</span><span class="text-muted">${escapeHtml(wh.date)}</span></div>`).join('')}</div>
      </details>
    ` : ''}`;
}

function renderWk61225() {
  const eq = state.fitnessPrefs.equipment || 'bodyweight';
  return `<div class="space-y-4">
    <div class="card p-4 text-sm text-muted">Optional advanced <strong class="text-slate-800 dark:text-slate-100">6-12-25 High-Density Giant-Set</strong> (6 heavy + 12 moderate + 25 light reps for mechanical tension &amp; metabolic stress) — tap each round as you finish. Showing moves for <strong>${escapeHtml(eq)}</strong>.</div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">${SIX_TWELVE_TWENTYFIVE.map((b, bi) => `
      <div class="card p-5 space-y-3">
        <h3 class="text-base font-bold">${b.label}</h3>
        <div class="space-y-2">${b.exercises.map(e => `<div class="p-2.5 rounded-xl surface-muted"><div class="text-[10px] font-bold text-accent uppercase">${e.phase}</div><div class="text-xs font-semibold mt-0.5">${escapeHtml(e[eq] || e.bodyweight)}</div></div>`).join('')}</div>
        <div class="pt-2 border-t border-theme">
          <div class="text-[10px] font-bold uppercase text-muted mb-1.5">Rounds</div>
          <div class="flex gap-2">${[1, 2, 3].map(r => {
            const key = `${bi}-${r}`;
            const done = !!state.sixTwelveChecks[key];
            return `<button data-612-check="${key}" class="flex-1 py-1.5 rounded-lg text-xs font-semibold border ${done ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted'}">R${r}</button>`;
          }).join('')}</div>
        </div>
      </div>`).join('')}
    </div></div>`;
}



function renderWkBody() {
  const metric = state.bodyMetric || 'weight';
  const trend = getBodyTrendCoaching();
  const curW = Number(getCurrentBodyWeightLb()) || 0;
  const targetW = Number(state.fitnessPrefs?.targetWeightLb) || 0;
  const hasGoal = targetW >= 60 && targetW <= 500;
  const startW = (state.bodyProgress || []).find(x => Number(x.weight) >= 60)?.weight || curW;
  let goalPct = 0, deltaText = '';
  if (hasGoal && curW) {
    const diff = Number((targetW - curW).toFixed(1));
    if (Math.abs(diff) <= 0.5) { goalPct = 100; deltaText = 'At goal weight!'; }
    else {
      deltaText = `${Math.abs(diff)} lb to ${diff > 0 ? 'gain' : 'lose'}`;
      const totalSpan = Math.abs(targetW - Number(startW || curW));
      const moved = (targetW > Number(startW || curW)) ? (curW - Number(startW || curW)) : (Number(startW || curW) - curW);
      goalPct = totalSpan > 0 ? Math.max(0, Math.min(100, Math.round((moved / totalSpan) * 100))) : 0;
    }
  }
  return `
    <!-- Consolidated Weight Goal, Coach Trend & Progress Chart -->
    <section class="card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-bold">Body Progress &amp; Goal</h3>
          <p class="text-xs text-muted">${hasGoal && curW ? `Current <strong>${curW} lb</strong> → Goal <strong>${targetW} lb</strong> · <span class="text-accent font-semibold">${escapeHtml(deltaText)}</span>` : 'Set a target weight to track progress on the chart.'}</p>
        </div>
        <form id="bp-goal-form" class="flex items-center gap-1.5">
          <input id="bp-goal-input" type="number" step="0.5" min="60" max="500" value="${hasGoal ? targetW : ''}" placeholder="Goal lb" class="w-24 px-2.5 py-1 rounded-lg text-xs tabular-nums" />
          <button type="submit" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-accent text-white">Save</button>
        </form>
      </div>
      ${hasGoal && curW ? `<div class="progress-bar-track h-1.5"><div class="h-full bg-sage-500 rounded-full transition-all" style="width:${goalPct}%"></div></div>` : ''}
      <p class="text-[11px] text-muted leading-snug"><strong class="text-slate-700 dark:text-slate-200">Best way:</strong> ${escapeHtml(getBodyGoalBestWay())}</p>
      ${trend ? `<div class="px-3 py-2 rounded-xl surface-muted flex items-center justify-between gap-2.5 border-l-4 ${trend.status === 'good' ? 'border-l-sage-500' : 'border-l-warm-500'}">
        <div class="text-xs text-muted min-w-0"><strong class="text-slate-800 dark:text-slate-100">Coach trend:</strong> ${escapeHtml(trend.text)}</div>
        ${trend.delta ? `<button type="button" id="bp-apply-cal-delta" data-cal-delta="${trend.delta}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent text-white shrink-0">${trend.delta > 0 ? '+' : ''}${trend.delta} kcal</button>` : ''}
      </div>` : ''}
      <div class="pt-2 border-t border-theme space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider text-muted">Trend Chart</span>
          <div class="flex gap-1">${[['weight', 'Weight (lb)'], ['waist', 'Waist (in)']].map(([k, lbl]) => `<button data-bp-metric="${k}" class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${metric === k ? 'bg-accent text-white' : 'surface-muted text-muted'}">${lbl}</button>`).join('')}</div>
        </div>
        <div class="relative h-48 w-full"><canvas id="body-prog-chart"></canvas></div>
      </div>
    </section>
    <section class="card p-4 space-y-3">
      <form id="body-log-form" class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <input id="bp-date" type="text" placeholder="Label (e.g. Wk 4)" class="px-3 py-1.5 rounded-xl text-xs" required />
        <input id="bp-weight" type="number" step="0.1" placeholder="Weight (lb)" class="px-3 py-1.5 rounded-xl text-xs" required />
        <input id="bp-waist" type="number" step="0.1" placeholder="Waist (in)" class="px-3 py-1.5 rounded-xl text-xs" />
        <button type="submit" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-accent text-white">Add Entry</button>
      </form>
      <div class="space-y-1 max-h-48 overflow-y-auto">${state.bodyProgress.map((bp, idx) => `<div class="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg surface-muted"><span class="font-semibold">${escapeHtml(bp.date)}</span><div class="flex items-center gap-3"><span>${bp.weight} lb · ${bp.waist || '—'} in</span><button data-del-bp="${idx}" class="text-muted hover:text-terra-500"><i data-lucide="x" class="w-3.5 h-3.5"></i></button></div></div>`).join('')}</div>
    </section>
    ${renderAppleHealthCard('body')}`;
}

function renderWkPrefs() {
  const rx = state.rehabExcludes || {};
  return `<section class="card p-5 max-w-xl space-y-4">
    <h3 class="text-base font-bold">Body Profile, Goals &amp; Gym</h3><p class="text-xs text-muted -mt-2">Set your weight, goal, experience, and gym here to build your workout and sync Fuel &amp; Meals targets.</p>
    <div>
      <label class="block text-xs font-semibold text-muted mb-1">Gym / Equipment Profile</label>
      <select id="pf-gym-key" class="w-full px-3 py-2.5 rounded-xl text-sm">
        ${Object.entries(GYM_PROFILES).map(([k, v]) => `<option value="${k}" ${(state.fitnessPrefs.gymKey || 'home_bodyweight') === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
      <p class="text-[11px] text-muted mt-1">${escapeHtml((GYM_PROFILES[state.fitnessPrefs.gymKey || 'home_bodyweight'] || GYM_PROFILES.home_bodyweight).note)}</p>
    </div>
    <div>
      <span class="block text-xs font-semibold text-muted mb-1.5">Available Equipment ${(state.fitnessPrefs.gymKey === 'custom') ? '(click to toggle)' : '(auto-set by gym)'}</span>
      <div class="flex flex-wrap gap-1.5">
        ${ALL_EQUIPMENT.map(eqItem => {
          const active = getActiveEquipmentList(state.fitnessPrefs).includes(eqItem.id);
          return `<button type="button" data-eq-toggle="${eqItem.id}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${active ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted text-muted'}">${active ? '✓ ' : ''}${eqItem.label}</button>`;
        }).join('')}
      </div>
    </div>
    <div>
      <span class="block text-xs font-semibold text-muted mb-1.5">Individual Focus Areas (optional — pick up to 2; prioritized first)</span>
      <div class="flex flex-wrap gap-1.5">
        <button type="button" data-focus-area="balanced" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${!(state.fitnessPrefs.focusAreas || []).length ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted text-muted'}">Balanced</button>
        ${FOCUS_AREAS.map(area => {
          const on = (state.fitnessPrefs.focusAreas || []).includes(area);
          return `<button type="button" data-focus-area="${area}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${on ? 'bg-sage-500 text-white border-transparent' : 'border-theme surface-muted text-muted'}">${on ? '✓ ' : ''}${area}</button>`;
        }).join('')}
      </div>
      <p class="text-[11px] text-muted mt-1">Run a 1–2 area focus for 4–8 weeks, then rotate. Priority moves keep full sets; others drop slightly for recovery.</p>
    </div>
    <div>
      <label class="block text-xs font-semibold text-muted mb-1">Body Goal (wires sets, reps, rest & nutrition targets)</label>
      <select id="pf-goal-key" class="w-full px-3 py-2.5 rounded-xl text-sm">
        ${Object.entries(BODY_GOALS).map(([k, v]) => `<option value="${k}" ${(state.fitnessPrefs.goalKey || 'gain_weight') === k ? 'selected' : ''}>${v.label} (${v.sets}×${v.reps}, ${v.restSecs}s rest)</option>`).join('')}
      </select>
      <p class="text-[11px] text-muted mt-1">${escapeHtml(getGoalSpec().tip)}</p>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
      <div>
        <label class="block text-xs font-semibold text-muted mb-1">Current Weight (lb)</label>
        <input id="pf-weight-lb" type="number" step="0.5" min="60" max="500" value="${escapeHtml(state.fitnessPrefs.currentWeightLb || '')}" placeholder="e.g. 155" class="w-full px-3 py-2 rounded-xl text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-muted mb-1">Goal Weight (lb)</label>
        <input id="pf-target-weight-lb" type="number" step="0.5" min="60" max="500" value="${escapeHtml(state.fitnessPrefs.targetWeightLb || '')}" placeholder="e.g. 145" class="w-full px-3 py-2 rounded-xl text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-muted mb-1">Experience Level</label>
        <select id="pf-experience" class="w-full px-3 py-2 rounded-xl text-sm">
          <option value="beginner" ${(state.fitnessPrefs.experience || 'beginner') === 'beginner' ? 'selected' : ''}>Beginner (&lt;6 mo)</option>
          <option value="intermediate" ${state.fitnessPrefs.experience === 'intermediate' ? 'selected' : ''}>Intermediate (6 mo–2 yr)</option>
          <option value="advanced" ${state.fitnessPrefs.experience === 'advanced' ? 'selected' : ''}>Advanced (2+ yr)</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-muted mb-1">Training Days / Wk</label>
        <select id="pf-days-wk" class="w-full px-3 py-2 rounded-xl text-sm">
          ${[2, 3, 4, 5].map(d => `<option value="${d}" ${(Number(state.fitnessPrefs.daysPerWeek) || 3) === d ? 'selected' : ''}>${d} days / wk</option>`).join('')}
        </select>
      </div>
    </div>
    <p class="text-[11px] text-muted leading-snug">Current weight refines your calorie &amp; protein targets (0.65–0.8 g/lb). Experience scales sets/exercise. <strong>Body type (ectomorph/mesomorph/endomorph) is intentionally skipped</strong> — sports science shows it doesn't meaningfully change your optimal sets, reps, or rest.</p>
    <label class="inline-flex items-center gap-2 text-xs text-muted cursor-pointer">
      <input id="pf-sync-nut" type="checkbox" checked class="rounded" />
      <span>Also sync Fuel & Meals targets to this goal (${getGoalSpec().calTarget} kcal / ${getGoalSpec().proTarget}g P)</span>
    </label>
    <div>
      <label class="block text-xs font-semibold text-muted mb-1">Exercises per Session</label>
      <select id="pf-cnt" class="w-full px-3 py-2.5 rounded-xl text-sm">
        <option value="auto" ${(!state.fitnessPrefs.exercisesPerDay || state.fitnessPrefs.exercisesPerDay === 'auto') ? 'selected' : ''}>Auto — Science-Based (${getGoalSpec().recommendedCount} exercises)</option>
        ${[[4, '4 exercises (Minimal / Heavy CNS)'], [5, '5 exercises (Balanced Strength &amp; Fat Loss)'], [6, '6 exercises (Standard Hypertrophy)'], [7, '7 exercises (Conditioning / High Volume)'], [8, '8 exercises (Extended Session)']].map(([n, lbl]) => `<option value="${n}" ${Number(state.fitnessPrefs.exercisesPerDay) === n ? 'selected' : ''}>${lbl}</option>`).join('')}
      </select>
      <p class="text-[11px] text-muted mt-1 leading-snug">${escapeHtml(getGoalSpec().countRationale)}</p>
    </div>
    <div><span class="block text-xs font-semibold text-muted mb-1.5">Active Rehab Filters</span><div class="flex flex-wrap gap-1.5">${Object.entries(rx).filter(([,v]) => v).map(([k]) => `<span class="text-[11px] px-2.5 py-0.5 rounded-full bg-terra-500/15 text-terra-600 capitalize">${k}</span>`).join('') || `<span class="text-xs text-muted">None active</span>`}</div></div>
    <details class="pt-3 border-t border-theme">
      <summary class="flex items-center justify-between cursor-pointer list-none select-none text-xs font-bold py-1">
        <span>Joint Protection &amp; Rehab Guards</span>
        <span class="text-[11px] font-normal text-muted">${Object.values(state.rehabExcludes || {}).filter(Boolean).length || 0} active</span>
      </summary>
      <div class="pt-2.5 space-y-2.5">
        <p class="text-[11px] text-muted">Toggle any sensitive area to filter risky moves out of your generated workout.</p>
        <div class="flex flex-wrap gap-1.5">
          ${[['achilles', 'Achilles'], ['knee', 'Knee'], ['back', 'Lower Back'], ['shoulder', 'Shoulder']].map(([k, lbl]) => `
            <button type="button" data-rehab-ex="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${(state.rehabExcludes || {})[k] ? 'bg-terra-500 text-white border-terra-500' : 'border-theme surface-muted text-muted'}">${(state.rehabExcludes || {})[k] ? 'Excluding ' : 'Protect '}${lbl}</button>
          `).join('')}
        </div>
        <div class="space-y-1.5 pt-1">${REHAB_ITEMS.map(r => `<div class="p-2.5 rounded-xl surface-muted text-[11px]"><strong>${r.area}:</strong> <span class="text-muted">Safer — ${r.safe}. Avoid — ${r.avoid}.</span></div>`).join('')}</div>
      </div>
    </details>
    <details class="pt-3 border-t border-theme">
      <summary class="flex items-center justify-between cursor-pointer list-none select-none text-xs font-bold py-1">
        <span>Smart Trainer Automation</span>
        <span class="text-[11px] font-normal text-muted">${Object.keys(state.exPerfHistory || {}).length} moves learned</span>
      </summary>
      <div class="pt-2.5 space-y-2.5 text-xs">
        <label class="flex items-center justify-between gap-3 cursor-pointer">
          <span class="text-muted">Auto-progression (suggests +lb / +reps from logged sets)</span>
          <input type="checkbox" data-coach-toggle="autoProgress" ${state.workoutCoach?.autoProgress !== false ? 'checked' : ''} class="rounded" />
        </label>
        <label class="flex items-center justify-between gap-3 cursor-pointer">
          <span class="text-muted">Auto-deload detection (every ~12 sessions)</span>
          <input type="checkbox" data-coach-toggle="autoDeload" ${state.workoutCoach?.autoDeload !== false ? 'checked' : ''} class="rounded" />
        </label>
        <label class="flex items-center justify-between gap-3 cursor-pointer">
          <span class="text-muted">Smart swap memory (avoids exercises you often skip)</span>
          <input type="checkbox" data-coach-toggle="smartSwaps" ${state.workoutCoach?.smartSwaps !== false ? 'checked' : ''} class="rounded" />
        </label>
        <div class="flex items-center justify-between gap-3 pt-1">
          <span class="text-muted">Variety &amp; Rotation (prevents boredom)</span>
          <select id="coach-novelty-mode" class="px-2.5 py-1 rounded-lg text-xs font-semibold">
            <option value="balanced" ${(state.workoutCoach?.noveltyMode || 'balanced') === 'balanced' ? 'selected' : ''}>Balanced (PR + Fresh)</option>
            <option value="high" ${state.workoutCoach?.noveltyMode === 'high' ? 'selected' : ''}>High Novelty (No Repeats)</option>
            <option value="consistent" ${state.workoutCoach?.noveltyMode === 'consistent' ? 'selected' : ''}>Consistent (Fixed Lifts)</option>
          </select>
        </div>
        <p class="text-[10px] text-muted">Library: ${EXERCISE_DB.length} exercises · ${Object.values(WARMUP_BY_AREA).reduce((s, a) => s + a.length, 0)} singular warm-ups (auto-rotated each session).</p>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-theme text-[11px] text-muted">
          <span>Sessions since deload: <strong class="text-slate-700 dark:text-slate-200">${Number(state.workoutCoach?.sessionsSinceDeload) || 0}</strong> · Avoided swaps: <strong class="text-slate-700 dark:text-slate-200">${Object.keys(state.exSwaps || {}).length}</strong></span>
          <div class="flex gap-1.5">
            <button type="button" id="coach-deload-toggle" class="px-2.5 py-1 rounded-lg font-semibold ${state.workoutCoach?.deloadActive ? 'bg-warm-500 text-white' : 'surface-muted'}">${state.workoutCoach?.deloadActive ? 'End Deload' : 'Start Deload'}</button>
            <button type="button" id="coach-reset-learned" class="px-2.5 py-1 rounded-lg font-semibold surface-muted text-terra-600">Reset Learned</button>
          </div>
        </div>
      </div>
    </details>
    <button id="save-wk-prefs" class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-accent text-white">Save & Regenerate</button>
  </section>`;
}

function openAddExerciseModal() {
  const gSpec = getGoalSpec();
  let query = '';
  let grp = 'All';
  let onlyMyEquip = true;

  const renderBody = () => {
    const allowedSet = new Set(getAllowedPool(state.fitnessPrefs).map(e => e.id));
    const inWorkout = new Set((state.currentWorkout || []).map(e => e.id));
    const q = query.trim().toLowerCase();
    const list = EXERCISE_DB.filter(ex => {
      if (onlyMyEquip && !allowedSet.has(ex.id)) return false;
      if (grp !== 'All' && ex.group !== grp) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.group.toLowerCase().includes(q) && !String(ex.equipment || '').toLowerCase().includes(q)) return false;
      return true;
    });

    openDetailModal('Add Exercise to Workout', `
      <div class="space-y-3">
        <div class="flex gap-2">
          <input id="add-ex-search" type="text" value="${escapeHtml(query)}" placeholder="Search 98 exercises (e.g. lunge, row, glute)..." class="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs" />
          <button type="button" id="add-ex-eq-toggle" class="px-2.5 py-2 rounded-xl text-[11px] font-semibold shrink-0 ${onlyMyEquip ? 'bg-accent text-white' : 'surface-muted text-muted'}">${onlyMyEquip ? 'My Gym' : 'All 98'}</button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${['All', 'Legs', 'Push', 'Pull', 'Core'].map(g => `<button type="button" data-add-grp="${g}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${grp === g ? 'bg-accent text-white' : 'surface-muted text-muted'}">${g}</button>`).join('')}
        </div>
        <div class="max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
          ${list.length === 0 ? `<p class="text-xs text-muted py-4 text-center">No matching moves. Try toggling "All 98" or add a custom exercise below.</p>` : list.map(ex => {
            const added = inWorkout.has(ex.id);
            return `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl surface-muted">
              <div class="min-w-0">
                <p class="text-xs font-semibold truncate">${escapeHtml(ex.name)}</p>
                <p class="text-[10px] text-muted">${escapeHtml(ex.group)} · ${escapeHtml(ex.equipment || 'bodyweight')} · ${escapeHtml(ex.reps || gSpec.reps)}</p>
              </div>
              <button type="button" data-pick-ex="${ex.id}" ${added ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${added ? 'opacity-50 surface-muted text-muted' : 'bg-sage-500 text-white hover:opacity-90'}">${added ? 'In workout' : '+ Add'}</button>
            </div>`;
          }).join('')}
        </div>

        <details class="pt-2 border-t border-theme">
          <summary class="text-xs font-bold text-accent cursor-pointer list-none flex items-center justify-between">
            <span>+ Create a Custom Exercise</span>
            <span class="text-[10px] font-normal text-muted">Tap to open</span>
          </summary>
          <form id="custom-ex-form" class="mt-2.5 space-y-2">
            <input id="cex-name" type="text" required placeholder="Exercise name (e.g. Kettlebell Swing)" class="w-full px-3 py-1.5 rounded-lg text-xs" />
            <div class="grid grid-cols-2 gap-2">
              <select id="cex-group" class="px-2.5 py-1.5 rounded-lg text-xs">
                <option value="Legs">Legs</option>
                <option value="Push">Push</option>
                <option value="Pull">Pull</option>
                <option value="Core">Core</option>
              </select>
              <select id="cex-equip" class="px-2.5 py-1.5 rounded-lg text-xs">
                <option value="bodyweight">Bodyweight</option>
                <option value="dumbbells">Dumbbells</option>
                <option value="barbell">Barbell</option>
                <option value="machines">Machines / Cables</option>
                <option value="bands">Resistance Bands</option>
                <option value="kettlebell">Kettlebell</option>
              </select>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input id="cex-sets" type="number" min="1" max="8" value="${gSpec.sets || 3}" placeholder="Sets" class="px-2.5 py-1.5 rounded-lg text-xs" />
              <input id="cex-reps" type="text" value="${escapeHtml(gSpec.reps || '10–12')}" placeholder="Reps (e.g. 10–12)" class="px-2.5 py-1.5 rounded-lg text-xs" />
            </div>
            <input id="cex-cue" type="text" placeholder="Optional form cue..." class="w-full px-3 py-1.5 rounded-lg text-xs" />
            <button type="submit" class="w-full py-2 rounded-xl text-xs font-semibold bg-accent text-white">Add Custom Exercise</button>
          </form>
        </details>
      </div>
    `);

    const searchEl = document.getElementById('add-ex-search');
    if (searchEl) {
      searchEl.focus();
      searchEl.setSelectionRange(searchEl.value.length, searchEl.value.length);
      searchEl.addEventListener('input', e => { query = e.target.value; renderBody(); });
    }
    document.getElementById('add-ex-eq-toggle')?.addEventListener('click', () => { onlyMyEquip = !onlyMyEquip; renderBody(); });
    document.querySelectorAll('[data-add-grp]').forEach(btn => btn.addEventListener('click', () => { grp = btn.dataset.addGrp; renderBody(); }));
    document.querySelectorAll('[data-pick-ex]').forEach(btn => btn.addEventListener('click', () => {
      const picked = EXERCISE_DB.find(x => x.id === btn.dataset.pickEx);
      if (!picked) return;
      const newEx = { ...picked, sets: gSpec.sets, reps: picked.reps || gSpec.reps };
      state.currentWorkout.push(newEx);
      ensureSetLogs(newEx);
      saveState();
      closeDetailModal();
      showToast(`Added ${picked.name} to your workout!`);
      render();
    }));
    document.getElementById('custom-ex-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const name = (document.getElementById('cex-name')?.value || '').trim();
      if (!name) return;
      const newEx = {
        id: 'custom-' + Date.now(),
        name,
        group: document.getElementById('cex-group')?.value || 'Legs',
        equipment: document.getElementById('cex-equip')?.value || 'bodyweight',
        sets: Math.max(1, Math.min(8, Number(document.getElementById('cex-sets')?.value) || gSpec.sets || 3)),
        reps: (document.getElementById('cex-reps')?.value || gSpec.reps || '10–12').trim(),
        cue: (document.getElementById('cex-cue')?.value || '').trim() || 'Move with smooth, steady control.'
      };
      state.currentWorkout.push(newEx);
      ensureSetLogs(newEx);
      saveState();
      closeDetailModal();
      showToast(`Added ${newEx.name} to your workout!`);
      render();
    });
  };

  renderBody();
}

function bindWorkout() {
  document.querySelectorAll('[data-wk-sub]').forEach(b => b.addEventListener('click', () => { if (b.dataset.wkSub !== 'session') { stopStretchTimer(); state.wkStretchOpen = false; } state.workoutSub = b.dataset.wkSub; saveState(); render(); }));
  document.getElementById('toggle-wk-controls')?.addEventListener('click', () => { state.wkControlsOpen = !state.wkControlsOpen; saveState(); render(); });
  document.getElementById('go-wk-setup')?.addEventListener('click', () => { state.workoutSub = 'setup'; saveState(); render(); });
  document.querySelectorAll('[data-coach-action]').forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.coachAction;
    if (!state.workoutCoach) state.workoutCoach = { ...DEFAULT_STATE.workoutCoach };
    if (act === 'start_deload') {
      state.workoutCoach.deloadActive = true;
      state.workoutCoach.deloadStartedAt = new Date().toISOString();
      showToast('Deload week started — lighter sets & loads for 7 days.');
    } else if (act === 'end_deload') {
      state.workoutCoach.deloadActive = false;
      state.workoutCoach.deloadStartedAt = '';
      state.workoutCoach.sessionsSinceDeload = 0;
      showToast('Deload complete — back to normal progression!');
    } else if (act === 'mvm') {
      document.getElementById('btn-mvm')?.click();
      return;
    } else if (act.startsWith('rotate:')) {
      const nextP = act.split(':')[1];
      if (WORKOUT_PRESETS[nextP]) {
        const oldIds = (state.currentWorkout || []).map(ex => ex.id);
        state.workoutPreset = nextP;
        state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, nextP, { shuffle: true, excludeIds: oldIds });
        state.workoutCheckoffs = {}; state.warmupCheckoffs = {};
        showToast(`Rotated to ${WORKOUT_PRESETS[nextP].label}`);
      }
    }
    saveState(); render();
  }));
  document.querySelectorAll('[data-apply-rec]').forEach(b => b.addEventListener('click', () => {
    const exId = b.dataset.applyRec;
    const recW = b.dataset.recW;
    const ex = state.currentWorkout.find(x => x.id === exId);
    if (!ex || !recW) return;
    const logs = ensureSetLogs(ex);
    const uni = isUnilateralExercise(ex);
    logs.forEach(sl => {
      if (uni) { sl.lw = recW; sl.rw = recW; }
      else { sl.w = recW; }
    });
    saveState(); showToast(`Applied ${recW} lb to ${ex.name}`); render();
  }));
  document.getElementById('bp-apply-cal-delta')?.addEventListener('click', (e) => {
    const delta = Number(e.currentTarget.dataset.calDelta) || 0;
    if (!delta) return;
    state.calorieGoal = Math.max(1200, Math.round((Number(state.calorieGoal) + delta) / 50) * 50);
    saveState(); showToast(`Fuel target updated to ${state.calorieGoal} kcal/day`); render();
  });
  document.getElementById('coach-novelty-mode')?.addEventListener('change', (e) => {
    if (!state.workoutCoach) state.workoutCoach = { ...DEFAULT_STATE.workoutCoach };
    state.workoutCoach.noveltyMode = e.target.value;
    saveState(); showToast(`Variety mode set to ${e.target.value === 'high' ? 'High Novelty' : e.target.value === 'consistent' ? 'Consistent' : 'Balanced'}.`); render();
  });
  document.querySelectorAll('[data-coach-toggle]').forEach(inp => inp.addEventListener('change', () => {
    if (!state.workoutCoach) state.workoutCoach = { ...DEFAULT_STATE.workoutCoach };
    state.workoutCoach[inp.dataset.coachToggle] = inp.checked;
    saveState(); render();
  }));
  document.getElementById('coach-deload-toggle')?.addEventListener('click', () => {
    if (!state.workoutCoach) state.workoutCoach = { ...DEFAULT_STATE.workoutCoach };
    state.workoutCoach.deloadActive = !state.workoutCoach.deloadActive;
    state.workoutCoach.deloadStartedAt = state.workoutCoach.deloadActive ? new Date().toISOString() : '';
    if (!state.workoutCoach.deloadActive) state.workoutCoach.sessionsSinceDeload = 0;
    saveState(); showToast(state.workoutCoach.deloadActive ? 'Deload week started.' : 'Deload week ended.'); render();
  });
  document.getElementById('coach-reset-learned')?.addEventListener('click', () => {
    const oldIds = (state.currentWorkout || []).map(ex => ex.id);
    state.exPerfHistory = {}; state.exSwaps = {}; state.exCompletions = {}; state.recentWorkoutIds = []; state.recentWarmupIds = [];
    state.workoutCoach = { ...DEFAULT_STATE.workoutCoach };
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset, { shuffle: true, excludeIds: oldIds });
    state.workoutCheckoffs = {}; state.warmupCheckoffs = {}; state.wkWarmupActive = false; state.wkWarmupIdx = 0; state.wkOpenEx = {};
    saveState(); showToast('Learned workout history cleared & fresh workout generated!'); render();
  });
  document.querySelectorAll('[data-ex-expand]').forEach(b => b.addEventListener('click', () => {
    if (!state.wkOpenEx) state.wkOpenEx = {};
    const id = b.dataset.exExpand;
    state.wkOpenEx[id] = !state.wkOpenEx[id];
    render();
  }));
  document.querySelectorAll('[data-rest-set]').forEach(b => b.addEventListener('click', () => startRestTimer(Number(b.dataset.restSet))));
  document.getElementById('rest-stop')?.addEventListener('click', () => { stopRestTimer(); render(); });
  document.getElementById('btn-rest-day')?.addEventListener('click', () => {
    state.bodyCheck.rested = true;
    if (!Array.isArray(state.workoutHistory)) state.workoutHistory = []; state.workoutHistory.unshift({ title: 'Rest & Active Recovery Day', sets: 0, date: new Date().toLocaleDateString() });
    addXP(10, 'Rest day honored — recovery builds strength!');
    render();
  });
  document.getElementById('btn-61225-modal')?.addEventListener('click', () => {
    openDetailModal('6-12-25 Giant-Set Method', renderWk61225());
    document.querySelectorAll('[data-612-check]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset['612Check'];
      state.sixTwelveChecks[k] = !state.sixTwelveChecks[k];
      b.classList.toggle('bg-sage-500', state.sixTwelveChecks[k]);
      b.classList.toggle('text-white', state.sixTwelveChecks[k]);
      b.classList.toggle('border-sage-500', state.sixTwelveChecks[k]);
      b.classList.toggle('surface-muted', !state.sixTwelveChecks[k]);
      saveState();
      if (state.sixTwelveChecks[k]) { addXP(8, 'Giant-set round done!'); }
    }));
  });
  document.getElementById('btn-mvm')?.addEventListener('click', () => {
    openDetailModal('5-Min Minimum Viable Movement', `
      <p class="text-xs text-muted mb-3">On low-energy days, showing up for 5 minutes counts as a full win.</p>
      <ul class="space-y-2 text-sm mb-4">
        <li class="p-2.5 rounded-xl surface-muted">1. March in place (60s)</li>
        <li class="p-2.5 rounded-xl surface-muted">2. Slow shoulder rolls (60s)</li>
        <li class="p-2.5 rounded-xl surface-muted">3. 10 bodyweight squats or chair stands</li>
        <li class="p-2.5 rounded-xl surface-muted">4. 10 wall push-ups & 3 deep breaths</li>
      </ul>
      <button id="mvm-done" class="w-full py-2.5 rounded-xl text-sm font-semibold bg-sage-500 text-white">Done! Mark Moved (+20 XP)</button>
    `);
    document.getElementById('mvm-done')?.addEventListener('click', () => {
      state.bodyCheck.moved = true; state.workoutLogCount++;
      if (!Array.isArray(state.workoutHistory)) state.workoutHistory = []; state.workoutHistory.unshift({ title: '5-Min Minimum Viable Movement', sets: 4, date: new Date().toLocaleDateString() });
      closeDetailModal(); addXP(20, 'Minimum Viable Movement logged!'); render();
    });
  });
  document.getElementById('wk-gym-select')?.addEventListener('change', e => {
    const gk = e.target.value;
    state.fitnessPrefs.gymKey = gk;
    state.fitnessPrefs.equipment = (GYM_PROFILES[gk] || GYM_PROFILES.home_bodyweight).mode;
    if (gk !== 'custom') state.fitnessPrefs.customEquipment = [...getActiveEquipmentList(state.fitnessPrefs)];
    const oldIds = (state.currentWorkout || []).map(ex => ex.id);
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset, { shuffle: true, excludeIds: oldIds });
    state.workoutCheckoffs = {}; state.warmupCheckoffs = {}; state.wkWarmupActive = false; state.wkWarmupIdx = 0;
    saveState(); showToast(`Gym set to ${(GYM_PROFILES[gk] || GYM_PROFILES.home_bodyweight).label}`); render();
  });
  document.getElementById('pf-gym-key')?.addEventListener('change', e => {
    // Preserve unsaved form edits so changing Gym never wipes Goal/Weight/Experience/Days
    const curGoal = document.getElementById('pf-goal-key')?.value;
    if (curGoal && BODY_GOALS[curGoal]) { state.fitnessPrefs.goalKey = curGoal; state.fitnessPrefs.goal = BODY_GOALS[curGoal].label; }
    const curWt = Number(document.getElementById('pf-weight-lb')?.value);
    if (curWt >= 60 && curWt <= 500) state.fitnessPrefs.currentWeightLb = curWt;
    const curTargetWt = Number(document.getElementById('pf-target-weight-lb')?.value);
    if (curTargetWt >= 60 && curTargetWt <= 500) state.fitnessPrefs.targetWeightLb = curTargetWt;
    const curExp = document.getElementById('pf-experience')?.value;
    if (curExp) state.fitnessPrefs.experience = curExp;
    const curDays = Number(document.getElementById('pf-days-wk')?.value);
    if (curDays >= 2 && curDays <= 6) state.fitnessPrefs.daysPerWeek = curDays;

    const gk = e.target.value;
    state.fitnessPrefs.gymKey = gk;
    state.fitnessPrefs.equipment = (GYM_PROFILES[gk] || GYM_PROFILES.home_bodyweight).mode;
    if (gk !== 'custom') state.fitnessPrefs.customEquipment = [...getActiveEquipmentList(state.fitnessPrefs)];
    saveState(); render();
  });
  document.querySelectorAll('[data-focus-area]').forEach(b => b.addEventListener('click', () => {
    const area = b.dataset.focusArea;
    if (area === 'balanced') {
      state.fitnessPrefs.focusAreas = [];
    } else {
      let cur = Array.isArray(state.fitnessPrefs.focusAreas) ? [...state.fitnessPrefs.focusAreas] : [];
      if (cur.includes(area)) cur = cur.filter(x => x !== area);
      else if (cur.length >= 2) { cur.shift(); cur.push(area); }
      else cur.push(area);
      state.fitnessPrefs.focusAreas = cur;
    }
    const oldIds = (state.currentWorkout || []).map(ex => ex.id);
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset, { shuffle: true, excludeIds: oldIds });
    state.workoutCheckoffs = {}; state.warmupCheckoffs = {}; state.wkWarmupIdx = 0; state.wkWarmupActive = false;
    saveState();
    showToast(state.fitnessPrefs.focusAreas.length ? `Focus set: ${state.fitnessPrefs.focusAreas.join(', ')}` : 'Reset to Balanced round-robin.');
    render();
  }));
  document.querySelectorAll('[data-eq-toggle]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.eqToggle;
    let cur = [...getActiveEquipmentList(state.fitnessPrefs)];
    if (cur.includes(id)) { if (cur.length > 1) cur = cur.filter(x => x !== id); else { showToast('Keep at least 1 equipment type.'); return; } }
    else cur.push(id);
    state.fitnessPrefs.gymKey = 'custom';
    state.fitnessPrefs.customEquipment = cur;
    state.fitnessPrefs.equipment = cur.some(x => ['barbell', 'smith', 'machines', 'cables'].includes(x)) ? 'gym' : cur.includes('dumbbells') ? 'dumbbells' : 'bodyweight';
    saveState(); render();
  }));
  document.getElementById('wk-preset-select')?.addEventListener('change', e => {
    const oldIds = (state.currentWorkout || []).map(ex => ex.id);
    state.workoutPreset = e.target.value;
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset, { shuffle: true, excludeIds: oldIds });
    state.workoutCheckoffs = {}; state.warmupCheckoffs = {}; state.wkWarmupActive = false; state.wkWarmupIdx = 0;
    saveState(); showToast(`Switched to ${WORKOUT_PRESETS[state.workoutPreset].label}!`); render();
  });
  document.querySelectorAll('[data-wk-mood]').forEach(b => b.addEventListener('click', () => {
    state.workoutCheckinMood = b.dataset.wkMood;
    saveState(); render();
  }));
  document.querySelectorAll('[data-wu-toggle]').forEach(el => el.addEventListener('click', () => {
    const id = el.dataset.wuToggle;
    state.warmupCheckoffs[id] = !state.warmupCheckoffs[id];
    saveState(); render();
  }));
  document.querySelectorAll('[data-swap-ex]').forEach(b => b.addEventListener('click', () => {
    const idx = Number(b.dataset.swapEx);
    const cur = state.currentWorkout[idx]; if (!cur) return;
    const pool = getAllowedPool(state.fitnessPrefs).filter(ex => ex.group === cur.group && !state.currentWorkout.some(c => c.id === ex.id));
    if (!pool.length) { showToast(`No other ${cur.group} move matches your equipment/rehab filters.`); return; }
    if (state.workoutCoach?.smartSwaps !== false) {
      if (!state.exSwaps) state.exSwaps = {};
      state.exSwaps[cur.id] = (state.exSwaps[cur.id] || 0) + 1;
    }
    const recSet = new Set(Array.isArray(state.recentWorkoutIds) ? state.recentWorkoutIds : []);
    const scoredPool = pool.map(ex => ({
      ex,
      s: -((state.exSwaps?.[ex.id] || 0) * 3) - (recSet.has(ex.id) ? 10 : 0) + Math.random() * 4
    })).sort((a, b) => b.s - a.s);
    const replacement = scoredPool[0].ex;
    const gSpec = getGoalSpec();
    state.currentWorkout[idx] = { ...replacement, sets: gSpec.sets, reps: isTimedExercise(replacement) ? replacement.reps : gSpec.reps };
    delete state.workoutCheckoffs[cur.id];
    saveState(); showToast(`Swapped to ${replacement.name}`); render();
  }));
  document.querySelectorAll('[data-remove-ex]').forEach(b => b.addEventListener('click', () => {
    const idx = Number(b.dataset.removeEx);
    const removed = state.currentWorkout[idx]; if (!removed) return;
    const savedChecks = state.workoutCheckoffs?.[removed.id] ? [...state.workoutCheckoffs[removed.id]] : null;
    const savedLogs = state.setLogs?.[removed.id] ? structuredClone(state.setLogs[removed.id]) : null;
    state.currentWorkout.splice(idx, 1);
    delete state.workoutCheckoffs[removed.id];
    if (state.wkOpenEx) delete state.wkOpenEx[removed.id];
    saveState();
    render();
    showToast(`Removed ${removed.name}.`, () => {
      state.currentWorkout.splice(Math.min(idx, state.currentWorkout.length), 0, removed);
      if (savedChecks) state.workoutCheckoffs[removed.id] = savedChecks;
      if (savedLogs) state.setLogs[removed.id] = savedLogs;
      saveState(); render();
    });
  }));
  document.getElementById('btn-add-ex')?.addEventListener('click', openAddExerciseModal);
  document.querySelectorAll('[data-ex-timer-toggle]').forEach(b => b.addEventListener('click', () => toggleExTimer(b.dataset.exTimerToggle)));
  document.querySelectorAll('[data-ex-timer-reset]').forEach(b => b.addEventListener('click', () => resetExTimer(b.dataset.exTimerReset)));
  document.querySelectorAll('[data-ex-timer-adj]').forEach(b => b.addEventListener('click', () => adjustExTimer(b.dataset.exTimerAdj, Number(b.dataset.delta) || 0)));
  document.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => {
    const ex = state.currentWorkout.find(x => x.id === b.dataset.ex); if (!ex) return;
    const c = ensureCheckoffs(ex), si = Number(b.dataset.set); c[si] = !c[si];
    if (c[si]) { addXP(4, `${ex.name} set ${si + 1}`); startRestTimer(getGoalSpec().restSecs || 60); }
    else { saveState(); render(); }
  }));
  document.getElementById('wu-start-btn')?.addEventListener('click', () => {
    const list = getWarmupsForWorkout(state.currentWorkout);
    const firstIncomplete = list.findIndex(w => !state.warmupCheckoffs[w.id]);
    state.wkWarmupActive = true;
    state.wkWarmupIdx = firstIncomplete >= 0 ? firstIncomplete : 0;
    saveState(); render();
  });
  document.getElementById('wu-close-btn')?.addEventListener('click', () => {
    state.wkWarmupActive = false; saveState(); render();
  });
  document.getElementById('wu-prev-btn')?.addEventListener('click', () => {
    state.wkWarmupIdx = Math.max(0, (Number(state.wkWarmupIdx) || 0) - 1);
    saveState(); render();
  });
  document.getElementById('wu-next-btn')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const id = btn.dataset.wuCur;
    const isLast = btn.dataset.wuLast === '1';
    if (id) state.warmupCheckoffs[id] = true;
    if (isLast) {
      state.wkWarmupActive = false;
      state.wkWarmupIdx = 0;
      addXP(10, 'Warm-up complete — ready to lift!');
    } else {
      state.wkWarmupIdx = (Number(state.wkWarmupIdx) || 0) + 1;
      saveState();
    }
    render();
  });
  document.querySelectorAll('[data-sl-ex]').forEach(inp => {
    const syncSetInput = (resolveBw) => {
      const exId = inp.dataset.slEx;
      const si = Number(inp.dataset.slSet);
      const field = inp.dataset.slF;
      if (!state.setLogs) state.setLogs = {};
      if (!Array.isArray(state.setLogs[exId])) state.setLogs[exId] = [];
      if (!state.setLogs[exId][si]) state.setLogs[exId][si] = {};
      let val = inp.value.trim();
      if (resolveBw && (field === 'w' || field === 'lw' || field === 'rw') && /^(bw|body\s*weight)$/i.test(val)) {
        const bwLb = getCurrentBodyWeightLb();
        if (bwLb) {
          val = bwLb;
          inp.value = bwLb;
        }
      }
      state.setLogs[exId][si][field] = val;
      saveState();
    };
    inp.addEventListener('input', () => syncSetInput(false));
    inp.addEventListener('change', () => syncSetInput(true));
  });
  document.querySelectorAll('[data-fill-bw]').forEach(btn => btn.addEventListener('click', () => {
    const exId = btn.dataset.fillBw;
    const bwLb = getCurrentBodyWeightLb();
    if (!bwLb) { showToast('Add your current weight in Body or Setup first.'); return; }
    const ex = (state.currentWorkout || []).find(x => x.id === exId);
    if (!ex) return;
    const logs = ensureSetLogs(ex);
    const uni = isUnilateralExercise(ex);
    logs.forEach(sl => {
      if (uni) { sl.lw = bwLb; sl.rw = bwLb; }
      else { sl.w = bwLb; }
    });
    saveState(); showToast(`Filled current bodyweight (${bwLb} lb).`); render();
  }));
  document.querySelectorAll('[data-ex-note]').forEach(inp => inp.addEventListener('change', () => {
    state.exerciseNotes[inp.dataset.exNote] = inp.value.trim(); saveState();
  }));
  document.getElementById('restart-wk')?.addEventListener('click', () => {
    const snap = {
      workoutCheckoffs: structuredClone(state.workoutCheckoffs || {}),
      warmupCheckoffs: structuredClone(state.warmupCheckoffs || {}),
      setLogs: structuredClone(state.setLogs || {}),
      exCompletions: structuredClone(state.exCompletions || {})
    };
    state.workoutCheckoffs = {};
    state.warmupCheckoffs = {};
    state.wkWarmupActive = false;
    state.wkWarmupIdx = 0;
    state.wkOpenEx = {};
    if (state.setLogs) {
      (state.currentWorkout || []).forEach(ex => { if (ex?.id) delete state.setLogs[ex.id]; });
    }
    if (state.exCompletions) {
      (state.currentWorkout || []).forEach(ex => { if (ex?.id) delete state.exCompletions[ex.id]; });
    }
    (state.currentWorkout || []).forEach(ex => { if (ex) ensureSetLogs(ex); });
    stopRestTimer(); stopExTimer();
    saveState();
    showToast('Workout reset to a clean slate.', () => {
      state.workoutCheckoffs = snap.workoutCheckoffs;
      state.warmupCheckoffs = snap.warmupCheckoffs;
      state.setLogs = snap.setLogs;
      state.exCompletions = snap.exCompletions;
      saveState(); render();
    });
    render();
  });
  document.getElementById('regen-wk')?.addEventListener('click', () => {
    const oldIds = (state.currentWorkout || []).map(ex => ex.id);
    const oldWuIds = getWarmupsForWorkout(state.currentWorkout || []).map(w => w.id).filter(id => id !== 'wu-ramp');
    state.recentWorkoutIds = [...new Set([...oldIds, ...(state.recentWorkoutIds || [])])].slice(0, 18);
    state.recentWarmupIds = [...new Set([...oldWuIds, ...(state.recentWarmupIds || [])])].slice(0, 16);
    state.wuRotateSeed = (Number(state.wuRotateSeed) || 0) + 1;
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset, { shuffle: true, excludeIds: oldIds });
    state.workoutCheckoffs = {}; state.warmupCheckoffs = {}; state.wkWarmupActive = false; state.wkWarmupIdx = 0;
    saveState(); showToast('Fresh workout & warm-up combo generated!'); render();
  });
  document.getElementById('finish-wk')?.addEventListener('click', () => {
    const setsDone = state.currentWorkout.reduce((s, ex) => s + ensureCheckoffs(ex).filter(Boolean).length, 0);
    const nextPreset = getSmartNextPreset(state.workoutPreset);
    openDetailModal('Session Complete — Quick Check-In', `
      <div class="space-y-3">
        <p class="text-xs text-muted">How did today's <strong class="text-slate-800 dark:text-slate-100">${setsDone} sets</strong> feel? This tunes your next workout automatically.</p>
        <div class="grid grid-cols-2 gap-2">
          ${[['Too Easy', 'bg-sage-500/15 text-sage-600'], ['Just Right', 'bg-accent-soft text-accent'], ['Hard', 'bg-warm-500/15 text-warm-600'], ['Wiped Out', 'bg-terra-500/15 text-terra-600']].map(([lbl, cls]) => `<button type="button" data-finish-effort="${lbl}" class="py-2.5 px-3 rounded-xl text-xs font-bold ${cls} hover:opacity-90">${lbl}</button>`).join('')}
        </div>
        ${nextPreset !== state.workoutPreset ? `<label class="flex items-center gap-2 text-xs text-muted pt-1 cursor-pointer"><input type="checkbox" id="finish-rotate-next" checked class="rounded" /><span>Rotate next session to <strong>${escapeHtml(WORKOUT_PRESETS[nextPreset]?.label || '')}</strong></span></label>` : ''}
      </div>
    `);
    document.querySelectorAll('[data-finish-effort]').forEach(eb => eb.addEventListener('click', () => {
      const effort = eb.dataset.finishEffort;
      const shouldRotate = !!document.getElementById('finish-rotate-next')?.checked;
      const summary = recordCompletedSessionToCoach(effort);
      state.workoutLogCount++; state.bodyCheck.moved = true;
      state.workoutHistory.unshift({ title: `${WORKOUT_PRESETS[state.workoutPreset]?.label || 'Workout'} (${effort})`, sets: setsDone, date: new Date().toLocaleDateString() });
      state.workoutCheckoffs = {}; state.warmupCheckoffs = {}; state.wkWarmupActive = false; state.wkWarmupIdx = 0; stopRestTimer();
      if (shouldRotate && nextPreset !== state.workoutPreset) {
        state.workoutPreset = nextPreset;
        state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset);
      }
      closeDetailModal();
      const parts = ['Workout saved!'];
      if (summary.prs > 0) parts.push(`${summary.prs} new PR${summary.prs > 1 ? 's' : ''}`);
      if (summary.readyNext > 0) parts.push(`${summary.readyNext} move${summary.readyNext > 1 ? 's' : ''} ready to bump`);
      addXP(40, parts.join(' · '));
      render();
    }));
  });
  document.querySelectorAll('[data-612-check]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset['612Check'];
    state.sixTwelveChecks[k] = !state.sixTwelveChecks[k];
    if (state.sixTwelveChecks[k]) { addXP(8, 'Giant-set round done!'); startRestTimer(90); } else { saveState(); render(); }
  }));
  document.getElementById('st-open-btn')?.addEventListener('click', () => {
    state.wkStretchOpen = true;
    state.stretchIdx = 0;
    state.stretchSecLeft = STRETCH_MOVES[0].secs;
    saveState(); render();
  });
  document.getElementById('st-close')?.addEventListener('click', () => {
    stopStretchTimer(); state.wkStretchOpen = false; saveState(); render();
  });
  document.getElementById('st-prev')?.addEventListener('click', () => { stopStretchTimer(); state.stretchIdx = Math.max(0, state.stretchIdx - 1); state.stretchSecLeft = STRETCH_MOVES[state.stretchIdx].secs; render(); });
  document.getElementById('st-next')?.addEventListener('click', () => { stopStretchTimer(); state.stretchIdx = (state.stretchIdx + 1) % STRETCH_MOVES.length; state.stretchSecLeft = STRETCH_MOVES[state.stretchIdx].secs; render(); });
  document.getElementById('st-toggle')?.addEventListener('click', () => { if (state.stretchRunning) { stopStretchTimer(); render(); } else { startStretchTimer(); document.getElementById('st-toggle').textContent = 'Pause'; } });
  document.querySelectorAll('[data-rehab-ex]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.rehabEx;
    state.rehabExcludes[k] = !state.rehabExcludes[k];
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset);
    state.workoutCheckoffs = {};
    saveState(); showToast(`Rehab filter updated — workout adjusted.`); render();
  }));
  document.querySelectorAll('[data-bp-metric]').forEach(b => b.addEventListener('click', () => { state.bodyMetric = b.dataset.bpMetric; saveState(); render(); }));
  document.querySelectorAll('[data-del-bp]').forEach(b => b.addEventListener('click', () => { state.bodyProgress.splice(Number(b.dataset.delBp), 1); saveState(); render(); }));
  bindAppleHealthHandlers('body');
  document.getElementById('save-wk-prefs')?.addEventListener('click', () => {
    const selGym = document.getElementById('pf-gym-key')?.value || state.fitnessPrefs.gymKey || 'home_bodyweight';
    state.fitnessPrefs.gymKey = selGym;
    state.fitnessPrefs.equipment = (GYM_PROFILES[selGym] || GYM_PROFILES.home_bodyweight).mode;
    const prevGoalKey = state.fitnessPrefs.goalKey || 'gain_weight';
    const prevGymKey = state.fitnessPrefs.gymKey || 'home_bodyweight';
    const oldWorkoutIds = (state.currentWorkout || []).map(ex => ex.id);
    const gk = document.getElementById('pf-goal-key')?.value || 'gain_weight';
    state.fitnessPrefs.goalKey = gk;
    state.fitnessPrefs.goal = (BODY_GOALS[gk] || BODY_GOALS.gain_weight).label;
    const goalOrGymChanged = (gk !== prevGoalKey) || (selGym !== prevGymKey);
    const wtVal = Number(document.getElementById('pf-weight-lb')?.value);
    state.fitnessPrefs.currentWeightLb = (wtVal >= 60 && wtVal <= 500) ? wtVal : '';
    const targetWtVal = Number(document.getElementById('pf-target-weight-lb')?.value);
    state.fitnessPrefs.targetWeightLb = (targetWtVal >= 60 && targetWtVal <= 500) ? targetWtVal : '';
    state.fitnessPrefs.experience = document.getElementById('pf-experience')?.value || 'beginner';
    state.fitnessPrefs.daysPerWeek = Number(document.getElementById('pf-days-wk')?.value) || 3;
    const pfCnt = document.getElementById('pf-cnt');
    if (pfCnt) state.fitnessPrefs.exercisesPerDay = pfCnt.value === 'auto' ? 'auto' : (Number(pfCnt.value) || 'auto');
    const personalized = getPersonalizedTargets(state.fitnessPrefs);
    if (document.getElementById('pf-sync-nut')?.checked) {
      state.calorieGoal = personalized.calTarget;
      state.proteinGoal = personalized.proTarget;
    }
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset, { shuffle: goalOrGymChanged, excludeIds: goalOrGymChanged ? oldWorkoutIds : [] });
    state.wuRotateSeed = (Number(state.wuRotateSeed) || 0) + (goalOrGymChanged ? 1 : 0);
    state.workoutCheckoffs = {}; state.warmupCheckoffs = {}; state.workoutSub = 'session';
    saveState(); showToast(goalOrGymChanged ? `New workout built for ${(BODY_GOALS[gk] || BODY_GOALS.gain_weight).label}!` : 'Workout preferences saved.'); render();
  });
  const bc = document.getElementById('body-prog-chart');
  if (bc && window.Chart) {
    const metric = state.bodyMetric || 'weight';
    const bodyDatasets = [{ label: metric === 'weight' ? 'Weight (lb)' : 'Waist (in)', data: state.bodyProgress.map(x => x[metric] || null), borderColor: metric === 'weight' ? '#3b6e8c' : '#4d8b7a', backgroundColor: metric === 'weight' ? 'rgba(59,110,140,0.12)' : 'rgba(77,139,122,0.12)', tension: 0.3, fill: true }];
    const goalWNum = Number(state.fitnessPrefs?.targetWeightLb);
    if (metric === 'weight' && goalWNum >= 60 && goalWNum <= 500 && state.bodyProgress.length) {
      bodyDatasets.push({ label: `Goal (${goalWNum} lb)`, data: state.bodyProgress.map(() => goalWNum), borderColor: '#4d8b7a', borderDash: [6, 4], pointRadius: 0, fill: false });
    }
    charts.body = new Chart(bc.getContext('2d'), {
      type: 'line',
      data: { labels: state.bodyProgress.map(x => x.date), datasets: bodyDatasets },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }
  document.getElementById('bp-goal-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const tw = Number(document.getElementById('bp-goal-input')?.value);
    state.fitnessPrefs.targetWeightLb = (tw >= 60 && tw <= 500) ? tw : '';
    saveState(); showToast(tw >= 60 && tw <= 500 ? `Goal weight saved (${tw} lb)!` : 'Goal weight cleared.'); render();
  });
  document.getElementById('body-log-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const w = Number(document.getElementById('bp-weight').value);
    if (!Number.isFinite(w) || w <= 0) { showToast('Enter a valid weight.'); return; }
    state.bodyProgress.push({ date: document.getElementById('bp-date').value.trim() || new Date().toLocaleDateString(), weight: w, waist: Number(document.getElementById('bp-waist').value) || 0 });
    if (w >= 60 && w <= 500) { state.fitnessPrefs.currentWeightLb = w; syncNutritionFromBodyGoals(); }
    addXP(10, 'Body check-in logged'); render();
  });
}

/* -------------------------------- SCHOOL -------------------------------- */
// Grounded in Retrieval Practice (Roediger & Karpicke 2006) & Distributed Practice (Dunlosky et al. 2013)
function autoBreakAssignment(a) {
  const t = (a.title || '').toLowerCase();
  if (/exam|quiz|test|midterm|final/.test(t)) {
    return [
      { text: 'Map core concepts & turn headings into self-test questions (15m)', done: false },
      { text: 'Active recall: answer questions closed-book, then check gaps (20m)', done: false },
      { text: 'Interleaved practice: mix 10 problems/flashcards on weak spots (20m)', done: false },
      { text: 'Spaced next-day retrieval check before exam (15m)', done: false }
    ];
  }
  if (/paper|essay|review|summary|reflection|report/.test(t)) {
    return [
      { text: 'Deconstruct rubric criteria & draft a 1-sentence thesis (10m)', done: false },
      { text: 'Gather peer-reviewed sources & map 1 claim per section (20m)', done: false },
      { text: 'Write rough draft without editing (lowers perfectionism friction, 25m)', done: false },
      { text: 'Check against rubric criteria, read aloud & submit (15m)', done: false }
    ];
  }
  return [
    { text: 'Behavioral activation: open prompt & set up workspace (5–10m)', done: false },
    { text: 'Complete first half in one focused time-box (20m)', done: false },
    { text: 'Finish remaining items & verify against instructions (20m)', done: false },
    { text: 'Final check & submit (5m)', done: false }
  ];
}

const ASSIGN_TYPES = ['Assignment', 'Exam', 'Paper', 'Discussion', 'Lab', 'Project'];
const ASSIGN_PRIORITIES = ['High', 'Normal', 'Low'];

function viewSchool() {
  const filter = state.schoolFilter || 'all';
  const statusView = state.schoolStatusView || 'active'; // 'active' | 'soon' | 'overdue' | 'submitted'
  const spread = computeStudySpread(filter);
  const all = Array.isArray(state.assignments) ? state.assignments : [];
  const scoped = filter === 'all' ? all : all.filter(a => a.courseId === filter);

  const activeAll = scoped.filter(a => a.status !== 'Submitted')
    .slice().sort((a, b) => getAssignDueDays(a) - getAssignDueDays(b));
  const overdueList = activeAll.filter(a => getAssignDueDays(a) < 0);
  const dueSoonList = activeAll.filter(a => { const d = getAssignDueDays(a); return d >= 0 && d <= 3; });
  const submitted = scoped.filter(a => a.status === 'Submitted');

  const shown = statusView === 'submitted' ? submitted
    : statusView === 'overdue' ? overdueList
    : statusView === 'soon' ? dueSoonList
    : activeAll;

  const totalHrs = scoped.reduce((s, a) => s + (Number(a.estHours) || 0), 0);
  const doneHrs = scoped.reduce((s, a) => s + (Number(a.estHours) || 0) * ((a.status === 'Submitted' ? 100 : Number(a.progress) || 0) / 100), 0);
  const wkPct = totalHrs ? Math.min(100, Math.round((doneHrs / totalHrs) * 100)) : 0;

  const urgencyBadge = (a) => {
    const n = getAssignDueDays(a);
    const isExam = !!a.isExam || a.type === 'Exam';
    const dt = formatDueDateShort(a);
    const dtSuffix = dt ? ` · ${dt}` : '';
    if (a.status === 'Submitted') return `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sage-500/15 text-sage-700 dark:text-emerald-300">Submitted${dtSuffix}</span>`;
    if (n < 0) return `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-terra-500/15 text-terra-600">Overdue ${Math.abs(n)}d${dtSuffix}</span>`;
    if (n === 0) return `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-warm-500/15 text-warm-600 dark:text-amber-300">${isExam ? 'Exam Today' : 'Due Today'}${dtSuffix}</span>`;
    if (n === 1) return `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-warm-500/15 text-warm-600 dark:text-amber-300">${isExam ? 'Exam Tmrw' : 'Tomorrow'}${dtSuffix}</span>`;
    if (n <= 3) return `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-warm-500/15 text-warm-600 dark:text-amber-300">${isExam ? `Exam · ${n}d` : `${n}d left`}${dtSuffix}</span>`;
    return `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full surface-muted text-muted">${isExam ? `Exam · ${n}d` : `${n}d left`}${dtSuffix}</span>`;
  };

  const renderCard = (a) => {
    const c = state.courses.find(x => x.id === a.courseId) || { code: 'GEN', color: '#3b6e8c' };
    const prog = a.status === 'Submitted' ? 100 : (Number(a.progress) || 0);
    const dueDays = getAssignDueDays(a);
    const perDay = Math.round(Math.max(0, (Number(a.estHours) || 1) * 60 * (1 - prog / 100)) / Math.max(1, dueDays || 1));
    const isOpen = !!(state.scOpenAssign && state.scOpenAssign[a.id]);
    const steps = Array.isArray(a.steps) ? a.steps : [];
    const nextStepIdx = steps.findIndex(s => !s.done);
    const nextStep = nextStepIdx >= 0 ? steps[nextStepIdx] : null;
    const status = a.status || (prog > 0 ? 'In Progress' : 'Not Started');
    const typeLbl = a.type || (a.isExam ? 'Exam' : 'Assignment');
    const prio = a.priority || 'Normal';
    const dueIso = a.dueDate || defaultDueDateIso(a.dueDays || 0);

    return `<div class="card p-3.5 sm:p-4 space-y-2.5 ${dueDays < 0 && a.status !== 'Submitted' ? 'border-l-4 border-l-terra-500' : ''}">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-1">
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style="background:${c.color}">${escapeHtml(c.code)}</span>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full surface-muted text-muted">${escapeHtml(typeLbl)}</span>
            ${prio === 'High' ? `<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-terra-500/15 text-terra-600">High</span>` : ''}
            ${urgencyBadge(a)}
            ${a.grade ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sage-500/15 text-sage-700 dark:text-emerald-300">Grade: ${escapeHtml(a.grade)}</span>` : ''}
            <span class="text-[11px] text-muted">${a.status === 'Submitted' ? (a.weight ? `${escapeHtml(a.weight)}% wt` : 'Done') : `${perDay}m/day`}</span>
          </div>
          <h4 class="text-sm font-bold truncate ${a.status === 'Submitted' ? 'line-through text-muted' : ''}">${escapeHtml(a.title)}</h4>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-sc-quick-sub="${a.id}" title="${a.status === 'Submitted' ? 'Reopen assignment' : 'Mark Submitted'}" class="px-2 py-1.5 rounded-lg text-[11px] font-semibold border ${a.status === 'Submitted' ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted text-muted hover:text-sage-600'}">✓</button>
          <button type="button" data-sc-focus="${a.id}" title="Start Focus Sprint" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent flex items-center gap-1"><i data-lucide="play" class="w-3 h-3"></i>Focus</button>
        </div>
      </div>

      ${!isOpen && nextStep && a.status !== 'Submitted' ? `
        <label class="flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg surface-muted cursor-pointer">
          <input type="checkbox" data-sc-step="${a.id}" data-sc-si="${nextStepIdx}" class="rounded shrink-0" />
          <span class="truncate"><strong class="text-[10px] uppercase text-accent mr-1">Next:</strong>${escapeHtml(nextStep.text)}</span>
        </label>
      ` : ''}

      <div class="flex items-center gap-3">
        <input type="range" min="0" max="100" step="5" value="${prog}" data-prog-assign="${a.id}" class="flex-1" />
        <span class="text-xs font-semibold w-9 text-right tabular-nums">${prog}%</span>
      </div>

      <div class="flex items-center justify-between text-[11px]">
        <button data-sc-expand="${a.id}" class="font-semibold text-muted hover:text-slate-800 dark:hover:text-slate-100">${isOpen ? 'Hide details' : `Steps &amp; details${steps.length ? ` (${steps.filter(s => s.done).length}/${steps.length})` : ''}`}</button>
        <button data-del-assign="${a.id}" class="text-muted hover:text-terra-500">Delete</button>
      </div>

      ${isOpen ? `
        <div class="pt-2.5 border-t border-theme space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-2">
            <input type="text" data-sc-title="${a.id}" value="${escapeHtml(a.title)}" placeholder="Assignment title..." class="px-2.5 py-1.5 rounded-lg text-xs font-medium" />
            <select data-sc-course-edit="${a.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold">
              ${state.courses.map(crs => `<option value="${crs.id}" ${a.courseId === crs.id ? 'selected' : ''}>${escapeHtml(crs.code)}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div>
              <label class="block text-[10px] text-muted mb-0.5">Due Date</label>
              <input type="date" value="${escapeHtml(dueIso)}" data-sc-duedate="${a.id}" class="w-full px-2 py-1 rounded-lg text-xs" />
            </div>
            <div>
              <label class="block text-[10px] text-muted mb-0.5">Type</label>
              <select data-sc-type="${a.id}" class="w-full px-2 py-1 rounded-lg text-xs">
                ${ASSIGN_TYPES.map(tp => `<option value="${tp}" ${typeLbl === tp ? 'selected' : ''}>${tp}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[10px] text-muted mb-0.5">Priority</label>
              <select data-sc-prio="${a.id}" class="w-full px-2 py-1 rounded-lg text-xs">
                ${ASSIGN_PRIORITIES.map(pr => `<option value="${pr}" ${prio === pr ? 'selected' : ''}>${pr}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[10px] text-muted mb-0.5">Est. Hours</label>
              <input type="number" min="0.5" max="60" step="0.5" value="${a.estHours}" data-sc-hrs="${a.id}" class="w-full px-2 py-1 rounded-lg text-xs tabular-nums" />
            </div>
          </div>
          <div class="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label class="block text-[10px] text-muted mb-0.5">Status</label>
              <select data-sc-status="${a.id}" class="w-full px-2 py-1 rounded-lg text-xs font-semibold">
                ${['Not Started', 'In Progress', 'Submitted'].map(st => `<option value="${st}" ${status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[10px] text-muted mb-0.5">Weight %</label>
              <input type="text" value="${escapeHtml(a.weight || '')}" data-sc-weight="${a.id}" placeholder="e.g. 15" class="w-full px-2 py-1 rounded-lg text-xs tabular-nums" />
            </div>
            <div>
              <label class="block text-[10px] text-muted mb-0.5">Grade</label>
              <input type="text" value="${escapeHtml(a.grade || '')}" data-sc-grade="${a.id}" placeholder="e.g. 95% / A" class="w-full px-2 py-1 rounded-lg text-xs" />
            </div>
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold uppercase text-muted">Micro-steps</span>
              ${!steps.length ? `<button data-sc-break="${a.id}" class="text-[11px] font-semibold text-accent hover:underline">Auto-break into steps</button>` : ''}
            </div>
            ${steps.map((st, si) => `
              <div class="flex items-center justify-between gap-2 text-xs p-2 rounded-lg surface-muted">
                <label class="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                  <input type="checkbox" data-sc-step="${a.id}" data-sc-si="${si}" ${st.done ? 'checked' : ''} class="rounded" />
                  <span class="${st.done ? 'line-through text-muted' : ''} truncate">${escapeHtml(st.text)}</span>
                </label>
                <button type="button" data-sc-del-step="${a.id}" data-sc-si="${si}" class="text-muted hover:text-terra-500 text-[11px] shrink-0">×</button>
              </div>
            `).join('')}
            <div class="flex gap-1.5 pt-0.5">
              <input type="text" data-sc-new-step-inp="${a.id}" placeholder="Add custom step..." class="flex-1 min-w-0 px-2.5 py-1 rounded-lg text-xs" />
              <button type="button" data-sc-add-step="${a.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent shrink-0">+ Step</button>
            </div>
          </div>

          <textarea data-sc-note="${a.id}" rows="2" placeholder="Rubric, submission link, or professor notes..." class="w-full px-3 py-1.5 rounded-lg text-xs">${escapeHtml(a.notes || '')}</textarea>
        </div>
      ` : ''}
    </div>`;
  };

  return `
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">School</h2>
          <p class="text-xs text-muted">Real due dates, micro-steps, grades &amp; one-tap Focus Sprints.</p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button data-sc-course="all" class="px-3 py-1 rounded-full text-[11px] font-semibold ${filter === 'all' ? 'bg-accent text-white' : 'surface-muted text-muted'}">All</button>
          ${state.courses.map(c => `<button data-sc-course="${c.id}" class="px-3 py-1 rounded-full text-[11px] font-semibold ${filter === c.id ? 'bg-accent text-white' : 'surface-muted text-muted'}">${escapeHtml(c.code)}</button>`).join('')}
          <button type="button" id="btn-paste-rubric" class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-accent text-white inline-flex items-center gap-1"><i data-lucide="sparkles" class="w-3 h-3"></i>Paste Rubric</button>
          <button type="button" id="btn-manage-courses" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-theme surface-muted text-accent">+ Edit Courses</button>
        </div>
      </div>

      <!-- Consolidated Study Summary, Progress & Status Filter -->
      <section class="card p-3.5 space-y-2.5">
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="py-1.5 px-2 rounded-xl surface-muted">
            <div class="text-sm font-bold tabular-nums">${activeAll.length}</div>
            <div class="text-[10px] text-muted">Active</div>
          </div>
          <div class="py-1.5 px-2 rounded-xl surface-muted">
            <div class="text-sm font-bold tabular-nums ${overdueList.length ? 'text-terra-600' : 'text-warm-600 dark:text-amber-300'}">${overdueList.length ? `${overdueList.length} late` : dueSoonList.length}</div>
            <div class="text-[10px] text-muted">${overdueList.length ? 'Overdue' : 'Due ≤ 3d'}</div>
          </div>
          <div class="py-1.5 px-2 rounded-xl surface-muted">
            <div class="text-sm font-bold tabular-nums text-accent">${spread[0].mins}m</div>
            <div class="text-[10px] text-muted">Today's Pace</div>
          </div>
        </div>
        <div class="space-y-1">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold">Study Progress</span>
            <span class="text-muted tabular-nums">${doneHrs.toFixed(1)} / ${totalHrs.toFixed(1)} hrs (${wkPct}%)</span>
          </div>
          <div class="progress-bar-track h-1.5"><div class="h-full bg-sage-500 rounded-full transition-all" style="width:${wkPct}%"></div></div>
        </div>
        <div class="pt-2 border-t border-theme flex flex-wrap items-center gap-1.5">
          ${[
            ['active', `Active (${activeAll.length})`],
            ['soon', `Due Soon (${dueSoonList.length})`],
            ['overdue', `Overdue (${overdueList.length})`],
            ['submitted', `Submitted (${submitted.length})`]
          ].map(([k, lbl]) => `<button type="button" data-sc-view="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusView === k ? 'bg-accent text-white' : 'surface-muted text-muted'}">${lbl}</button>`).join('')}
        </div>
      </section>

      <!-- Assignment Cards -->
      <div class="space-y-2.5">
        ${shown.length ? shown.map(renderCard).join('') : `<div class="card p-5 text-center text-sm text-muted">No assignments in this view${filter !== 'all' ? ' for this course' : ''}.</div>`}
      </div>

      <!-- Add Assignment / Exam -->
      <details class="card">
        <summary class="px-4 py-3 flex items-center justify-between cursor-pointer list-none select-none text-xs font-bold">
          <span class="flex items-center gap-1.5"><i data-lucide="plus" class="w-3.5 h-3.5 text-accent"></i>Add Assignment / Exam</span>
        </summary>
        <form id="add-assign-form" class="px-4 pb-4 grid grid-cols-2 sm:grid-cols-6 gap-2">
          <input id="assign-title" type="text" placeholder="Title (e.g. Case Study Paper)..." class="col-span-2 sm:col-span-3 px-3 py-2 rounded-xl text-sm" required />
          <select id="assign-course" class="px-3 py-2 rounded-xl text-sm">${state.courses.map(c => `<option value="${c.id}">${escapeHtml(c.code)}</option>`).join('')}</select>
          <select id="assign-type" class="px-3 py-2 rounded-xl text-sm">${ASSIGN_TYPES.map(tp => `<option value="${tp}">${tp}</option>`).join('')}</select>
          <select id="assign-prio" class="px-3 py-2 rounded-xl text-sm">${ASSIGN_PRIORITIES.map(pr => `<option value="${pr}" ${pr === 'Normal' ? 'selected' : ''}>${pr} priority</option>`).join('')}</select>
          <div class="col-span-2 sm:col-span-2">
            <label class="block text-[10px] text-muted mb-0.5">Due Date</label>
            <input id="assign-duedate" type="date" value="${defaultDueDateIso(3)}" class="w-full px-3 py-2 rounded-xl text-sm" required />
          </div>
          <div>
            <label class="block text-[10px] text-muted mb-0.5">Est. Hrs</label>
            <input id="assign-hours" type="number" min="0.5" max="60" step="0.5" value="2" class="w-full px-3 py-2 rounded-xl text-sm" />
          </div>
          <div>
            <label class="block text-[10px] text-muted mb-0.5">Weight %</label>
            <input id="assign-weight" type="text" placeholder="opt." class="w-full px-3 py-2 rounded-xl text-sm" />
          </div>
          <div class="col-span-2 flex items-end">
            <button type="submit" class="w-full px-3.5 py-2 rounded-xl text-sm font-semibold bg-accent text-white">Add Assignment</button>
          </div>
        </form>
      </details>

      <!-- Collapsible 7-Day Workload Chart -->
      <details class="card" id="school-chart-details">
        <summary class="px-4 py-3 flex items-center justify-between cursor-pointer list-none select-none text-xs font-semibold text-muted">
          <span>7-Day Workload Spreader</span>
          <span class="text-accent font-semibold">Today: ${spread[0].mins} min</span>
        </summary>
        <div class="px-4 pb-4">
          <div class="relative h-48 w-full"><canvas id="study-spread-chart"></canvas></div>
        </div>
      </details>
    </div>`;
}

const COURSE_COLORS = ['#3b6e8c', '#4d8b7a', '#b57c4b', '#8a6b9e', '#b5655b', '#4f7cac'];
function parseDateFromText(txt) {
  if (!txt) return '';
  const s = String(txt);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const toIso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  // YYYY-MM-DD
  let m = s.match(/\b(20\d{2})-(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])\b/);
  if (m) return toIso(Number(m[1]), Number(m[2]), Number(m[3]));

  // Month DD, YYYY or Month DD
  const months = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };
  m = s.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d{2}))?/i);
  if (m) {
    const mon = months[m[1].toLowerCase()];
    const day = Number(m[2]);
    let yr = m[3] ? Number(m[3]) : now.getFullYear();
    if (!m[3]) {
      const cand = new Date(yr, mon - 1, day);
      if (cand.getTime() < now.getTime() - 45 * 86400000) yr += 1;
    }
    return toIso(yr, mon, day);
  }

  // MM/DD/YYYY or MM/DD
  m = s.match(/\b(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])(?:\/(\d{2,4}))?\b/);
  if (m) {
    const mon = Number(m[1]);
    const day = Number(m[2]);
    let yr = now.getFullYear();
    if (m[3]) yr = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return toIso(yr, mon, day);
  }

  // Relative weekday ("Due Sunday", "by Friday")
  const wdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  m = s.match(/(?:due|by|on)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
  if (m) {
    const target = wdays.indexOf(m[1].toLowerCase());
    let delta = (target - now.getDay() + 7) % 7;
    if (delta === 0) delta = 7;
    return defaultDueDateIso(delta);
  }
  return '';
}

function detectAssignType(txt) {
  const s = String(txt || '').toLowerCase();
  if (/\b(exam|midterm|final|quiz|test)\b/.test(s)) return 'Exam';
  if (/\b(discussion|forum|post|reply|peer response)\b/.test(s)) return 'Discussion';
  if (/\b(lab|experiment|practicum)\b/.test(s)) return 'Lab';
  if (/\b(project|presentation|deck|capstone|proposal|prototype)\b/.test(s)) return 'Project';
  if (/\b(paper|essay|literature review|reflection|case study|report|summary|memo)\b/.test(s)) return 'Paper';
  return 'Assignment';
}

function parseRubricOrSyllabus(rawText, fallbackCourseId) {
  const clean = String(rawText || '').replace(/\r/g, '').trim();
  if (!clean) return [];
  const lines = clean.split('\n').map(l => l.trim()).filter(Boolean);

  // Detect course code match from existing courses
  const matchCourse = (txt) => {
    const low = txt.toLowerCase();
    for (const c of (state.courses || [])) {
      if (c.code && low.includes(c.code.toLowerCase())) return c.id;
      if (c.name && c.name.length > 3 && low.includes(c.name.toLowerCase())) return c.id;
    }
    return fallbackCourseId || state.courses?.[0]?.id || '';
  };

  // Check if this is a multi-item syllabus list (2+ lines each containing a date)
  const datedLines = lines.filter(l => parseDateFromText(l) && l.length >= 8 && l.length <= 180 && !/^[-•*]\s*(criteria|rubric|points|grading)/i.test(l));
  const looksLikeSyllabusList = datedLines.length >= 2 && datedLines.length >= Math.floor(lines.length * 0.45);

  if (looksLikeSyllabusList) {
    return datedLines.slice(0, 12).map((line, i) => {
      const dueDate = parseDateFromText(line) || defaultDueDateIso(3 + i * 2);
      const wtM = line.match(/(\d{1,3})\s*(?:%|pts?|points?)/i);
      const title = line
        .replace(/\(?\s*\b(?:due|by)\b.*$/i, '')
        .replace(/\b(20\d{2}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/g, '')
        .replace(/\(?\s*\d{1,3}\s*(?:%|pts?|points?)\s*\)?/gi, '')
        .replace(/[\s\-–:|•(\[,]+$/, '')
        .replace(/\s{2,}/g, ' ')
        .trim() || line.slice(0, 80);
      const type = detectAssignType(line);
      return {
        title: title.slice(0, 100),
        courseId: matchCourse(line + ' ' + clean.slice(0, 120)),
        type,
        priority: (type === 'Exam' || type === 'Project' || type === 'Paper') ? 'High' : 'Normal',
        dueDate,
        estHours: type === 'Exam' ? 4 : type === 'Paper' || type === 'Project' ? 3 : 1.5,
        weight: wtM ? wtM[1] : '',
        steps: autoBreakAssignment({ title }),
        notes: line
      };
    });
  }

  // Otherwise parse as a single detailed assignment / rubric prompt
  const titleLine = lines.find(l => l.length >= 4 && !/^(due|points|weight|rubric|instructions|overview|criteria):?$/i.test(l)) || 'New Assignment';
  const title = titleLine.replace(/^(assignment|prompt|rubric|title)\s*[:\-–]\s*/i, '').slice(0, 110);
  const dueDate = parseDateFromText(clean) || defaultDueDateIso(4);
  const type = detectAssignType(clean);

  // Extract weight or points
  const pctM = clean.match(/(\d{1,2})\s*%/);
  const ptsM = clean.match(/(\d{1,4})\s*(?:pts|points)\b/i);
  const weight = pctM ? pctM[1] : (ptsM ? `${ptsM[1]} pts` : '');

  // Extract rubric criteria / bullet deliverables as micro-steps
  const stepLines = [];
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i];
    const isBullet = /^([\-•*▪▸]|\d+[.)]|[a-z][.)]|criterion\s*\d+|part\s*\d+|step\s*\d+)/i.test(l);
    if (isBullet) {
      const cleaned = l.replace(/^([\-•*▪▸]|\d+[.)]|[a-z][.)])\s*/i, '').trim();
      if (cleaned.length >= 6 && cleaned.length <= 160 && !stepLines.includes(cleaned)) {
        stepLines.push(cleaned);
      }
    }
    if (stepLines.length >= 8) break;
  }

  const pageM = clean.match(/(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?\s*pages?\b/i);
  let estHours = type === 'Exam' ? 4 : type === 'Paper' || type === 'Project' ? 3.5 : type === 'Discussion' ? 1 : 2;
  if (pageM) estHours = Math.max(2, Math.min(12, Math.round((Number(pageM[2] || pageM[1]) * 0.75) * 2) / 2));
  else if (stepLines.length >= 5) estHours = Math.max(estHours, 3);

  const highPrio = type === 'Exam' || type === 'Project' || (pctM && Number(pctM[1]) >= 15) || (ptsM && Number(ptsM[1]) >= 100);

  return [{
    title,
    courseId: matchCourse(clean),
    type,
    priority: highPrio ? 'High' : 'Normal',
    dueDate,
    estHours,
    weight,
    steps: stepLines.length ? stepLines.map(text => ({ text, done: false })) : autoBreakAssignment({ title }),
    notes: clean.slice(0, 1200)
  }];
}

function openRubricImportModal() {
  let parsedItems = [];
  let rawDraft = '';
  let defaultCourse = (state.schoolFilter && state.schoolFilter !== 'all') ? state.schoolFilter : (state.courses?.[0]?.id || '');

  const renderModal = () => {
    openDetailModal('Paste Rubric or Syllabus', `
      <div class="space-y-3">
        <p class="text-xs text-muted">Copy &amp; paste an assignment prompt, rubric criteria, or a syllabus list with due dates. Aviva extracts the title, due date, weight, and micro-steps offline.</p>
        <div class="flex items-center gap-2 text-xs">
          <label class="text-muted shrink-0">Default course:</label>
          <select id="rubric-course" class="flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold">
            ${state.courses.map(c => `<option value="${c.id}" ${defaultCourse === c.id ? 'selected' : ''}>${escapeHtml(c.code)}${c.name ? ` — ${escapeHtml(c.name)}` : ''}</option>`).join('')}
          </select>
        </div>
        <textarea id="rubric-text" rows="5" placeholder="Paste your rubric, assignment instructions, or syllabus schedule here..." class="w-full px-3 py-2 rounded-xl text-xs">${escapeHtml(rawDraft)}</textarea>
        <div class="flex justify-end">
          <button type="button" id="rubric-parse-btn" class="px-4 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Extract Assignments</button>
        </div>
        ${parsedItems.length ? `
          <div class="pt-3 border-t border-theme space-y-2.5">
            <div class="text-xs font-bold">Preview (${parsedItems.length} ${parsedItems.length === 1 ? 'item' : 'items'})</div>
            <div class="max-h-56 overflow-y-auto space-y-2">
              ${parsedItems.map((it, idx) => `
                <div class="p-2.5 rounded-xl surface-muted space-y-1.5 text-xs">
                  <div class="flex items-center gap-2">
                    <input type="checkbox" data-rp-keep="${idx}" checked class="rounded" />
                    <input type="text" data-rp-title="${idx}" value="${escapeHtml(it.title)}" class="flex-1 min-w-0 px-2 py-1 rounded-lg text-xs font-semibold" />
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <input type="date" data-rp-date="${idx}" value="${escapeHtml(it.dueDate)}" class="px-2 py-0.5 rounded-lg text-[11px]" />
                    <span class="px-2 py-0.5 rounded-full bg-accent-soft text-accent font-semibold">${escapeHtml(it.type)}</span>
                    <span class="text-muted">${it.estHours}h · ${it.steps.length} steps${it.weight ? ` · ${escapeHtml(it.weight)}` : ''}</span>
                  </div>
                </div>
              `).join('')}
            </div>
            <button type="button" id="rubric-save-btn" class="w-full py-2.5 rounded-xl text-xs font-semibold bg-sage-500 text-white">Add ${parsedItems.length} to School</button>
          </div>
        ` : ''}
      </div>
    `);

    document.getElementById('rubric-course')?.addEventListener('change', e => { defaultCourse = e.target.value; });
    document.getElementById('rubric-parse-btn')?.addEventListener('click', () => {
      rawDraft = document.getElementById('rubric-text')?.value || '';
      parsedItems = parseRubricOrSyllabus(rawDraft, defaultCourse);
      if (!parsedItems.length) { showToast('Paste some rubric or syllabus text first.'); return; }
      renderModal();
    });
    document.querySelectorAll('[data-rp-title]').forEach(inp => inp.addEventListener('input', () => {
      const idx = Number(inp.dataset.rpTitle);
      if (parsedItems[idx]) parsedItems[idx].title = inp.value;
    }));
    document.querySelectorAll('[data-rp-date]').forEach(inp => inp.addEventListener('change', () => {
      const idx = Number(inp.dataset.rpDate);
      if (parsedItems[idx] && inp.value) parsedItems[idx].dueDate = inp.value;
    }));
    document.getElementById('rubric-save-btn')?.addEventListener('click', () => {
      let added = 0;
      parsedItems.forEach((it, idx) => {
        const keep = document.querySelector(`[data-rp-keep="${idx}"]`)?.checked !== false;
        if (!keep || !it.title.trim()) return;
        const a = {
          id: 'a-' + Date.now() + '-' + idx,
          courseId: it.courseId || defaultCourse,
          title: it.title.trim(),
          type: it.type,
          priority: it.priority,
          dueDate: it.dueDate,
          dueDays: getAssignDueDays({ dueDate: it.dueDate }),
          estHours: it.estHours,
          weight: it.weight,
          grade: '',
          progress: 0,
          status: 'Not Started',
          isExam: it.type === 'Exam',
          steps: it.steps,
          notes: it.notes
        };
        state.assignments.unshift(a);
        added++;
      });
      if (added > 0) {
        state.schoolStatusView = 'active';
        addXP(added * 5, `Imported ${added} assignment${added > 1 ? 's' : ''} from rubric!`);
        closeDetailModal();
        render();
      }
    });
  };

  renderModal();
}

function openCoursesManager() {
  const renderBody = () => `
    <div class="space-y-3">
      <div class="space-y-2 max-h-56 overflow-y-auto">
        ${state.courses.map(c => `
          <div class="flex items-center gap-2 p-2 rounded-xl surface-muted">
            <input type="color" data-crs-color="${c.id}" value="${c.color || '#3b6e8c'}" class="w-7 h-7 rounded cursor-pointer border-0 bg-transparent shrink-0" />
            <input type="text" data-crs-code="${c.id}" value="${escapeHtml(c.code)}" placeholder="Code" class="w-24 px-2 py-1 rounded-lg text-xs font-semibold" />
            <input type="text" data-crs-name="${c.id}" value="${escapeHtml(c.name || '')}" placeholder="Course name (optional)" class="flex-1 min-w-0 px-2 py-1 rounded-lg text-xs" />
            <button type="button" data-crs-del="${c.id}" class="text-muted hover:text-terra-500 text-xs font-bold px-1">×</button>
          </div>
        `).join('') || `<p class="text-xs text-muted">No courses yet — add one below.</p>`}
      </div>
      <form id="crs-add-form" class="pt-2 border-t border-theme flex flex-wrap gap-2">
        <input id="crs-new-code" type="text" placeholder="Code (e.g. PSY-201)" class="w-28 px-2.5 py-1.5 rounded-lg text-xs font-semibold" required />
        <input id="crs-new-name" type="text" placeholder="Course name (optional)" class="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg text-xs" />
        <button type="submit" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white">+ Add</button>
      </form>
      <div class="flex justify-end pt-1">
        <button type="button" id="crs-done-btn" class="px-4 py-1.5 rounded-lg text-xs font-semibold bg-sage-500 text-white">Done</button>
      </div>
    </div>`;

  openDetailModal('Manage Courses', renderBody());

  const wire = () => {
    document.querySelectorAll('[data-crs-color]').forEach(inp => inp.addEventListener('change', () => {
      const c = state.courses.find(x => x.id === inp.dataset.crsColor);
      if (c) { c.color = inp.value; saveState(); }
    }));
    document.querySelectorAll('[data-crs-code]').forEach(inp => inp.addEventListener('change', () => {
      const c = state.courses.find(x => x.id === inp.dataset.crsCode);
      if (c && inp.value.trim()) { c.code = inp.value.trim(); saveState(); }
    }));
    document.querySelectorAll('[data-crs-name]').forEach(inp => inp.addEventListener('change', () => {
      const c = state.courses.find(x => x.id === inp.dataset.crsName);
      if (c) { c.name = inp.value.trim(); saveState(); }
    }));
    document.querySelectorAll('[data-crs-del]').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.dataset.crsDel;
      if (state.courses.length <= 1) { showToast('Keep at least 1 course.'); return; }
      state.courses = state.courses.filter(x => x.id !== id);
      const fallback = state.courses[0].id;
      (state.assignments || []).forEach(a => { if (a.courseId === id) a.courseId = fallback; });
      if (state.schoolFilter === id) state.schoolFilter = 'all';
      saveState(); openCoursesManager(); render();
    }));
    document.getElementById('crs-add-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const code = document.getElementById('crs-new-code').value.trim();
      const name = document.getElementById('crs-new-name').value.trim();
      if (!code) return;
      const color = COURSE_COLORS[state.courses.length % COURSE_COLORS.length];
      state.courses.push({ id: 'c-' + Date.now(), code, name, color });
      saveState(); showToast(`Added ${code}!`); openCoursesManager(); render();
    });
    document.getElementById('crs-done-btn')?.addEventListener('click', () => { closeDetailModal(); render(); });
  };
  wire();
}

function bindSchool() {
  document.getElementById('btn-paste-rubric')?.addEventListener('click', openRubricImportModal);
  document.getElementById('btn-manage-courses')?.addEventListener('click', openCoursesManager);
  document.querySelectorAll('[data-sc-course]').forEach(b => b.addEventListener('click', () => {
    state.schoolFilter = b.dataset.scCourse; saveState(); render();
  }));
  document.querySelectorAll('[data-sc-view]').forEach(b => b.addEventListener('click', () => {
    state.schoolStatusView = b.dataset.scView; saveState(); render();
  }));
  document.querySelectorAll('[data-sc-quick-sub]').forEach(b => b.addEventListener('click', () => {
    const a = state.assignments.find(x => x.id === b.dataset.scQuickSub);
    if (!a) return;
    if (a.status === 'Submitted') {
      a.status = 'In Progress';
      if (a.progress === 100) a.progress = 80;
      saveState(); showToast(`Reopened "${a.title}".`);
    } else {
      a.status = 'Submitted';
      a.progress = 100;
      addXP(20, `Submitted "${a.title}"!`);
    }
    render();
  }));
  document.querySelectorAll('[data-sc-title]').forEach(inp => inp.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === inp.dataset.scTitle);
    if (a && inp.value.trim()) { a.title = inp.value.trim(); saveState(); showToast('Title updated.'); render(); }
  }));
  document.querySelectorAll('[data-sc-course-edit]').forEach(sel => sel.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === sel.dataset.scCourseEdit);
    if (a) { a.courseId = sel.value; saveState(); render(); }
  }));
  document.querySelectorAll('[data-sc-duedate]').forEach(inp => inp.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === inp.dataset.scDuedate);
    if (a && inp.value) { a.dueDate = inp.value; a.dueDays = getAssignDueDays(a); saveState(); render(); }
  }));
  document.querySelectorAll('[data-sc-type]').forEach(sel => sel.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === sel.dataset.scType);
    if (a) { a.type = sel.value; a.isExam = sel.value === 'Exam'; saveState(); render(); }
  }));
  document.querySelectorAll('[data-sc-prio]').forEach(sel => sel.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === sel.dataset.scPrio);
    if (a) { a.priority = sel.value; saveState(); render(); }
  }));
  document.querySelectorAll('[data-sc-weight]').forEach(inp => inp.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === inp.dataset.scWeight);
    if (a) { a.weight = inp.value.trim(); saveState(); render(); }
  }));
  document.querySelectorAll('[data-sc-grade]').forEach(inp => inp.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === inp.dataset.scGrade);
    if (a) { a.grade = inp.value.trim(); saveState(); render(); }
  }));
  const syncAssignFromSteps = (a) => {
    if (!a || !Array.isArray(a.steps) || !a.steps.length) return;
    const wasSub = a.status === 'Submitted';
    const doneCount = a.steps.filter(s => s.done).length;
    a.progress = Math.round((doneCount / a.steps.length) * 100);
    if (a.progress === 100) {
      a.status = 'Submitted';
      if (!wasSub) addXP(20, `Submitted "${a.title}"!`);
    } else if (a.progress > 0) {
      a.status = 'In Progress';
    } else {
      a.status = 'Not Started';
    }
  };
  document.querySelectorAll('[data-sc-add-step]').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.dataset.scAddStep;
    const inp = document.querySelector(`[data-sc-new-step-inp="${id}"]`);
    const txt = inp?.value.trim();
    if (!txt) return;
    const a = state.assignments.find(x => x.id === id);
    if (!a) return;
    if (!Array.isArray(a.steps)) a.steps = [];
    a.steps.push({ text: txt, done: false });
    syncAssignFromSteps(a);
    saveState(); render();
  }));
  document.querySelectorAll('[data-sc-del-step]').forEach(btn => btn.addEventListener('click', () => {
    const a = state.assignments.find(x => x.id === btn.dataset.scDelStep);
    if (!a || !Array.isArray(a.steps)) return;
    a.steps.splice(Number(btn.dataset.scSi), 1);
    syncAssignFromSteps(a);
    saveState(); render();
  }));
  document.querySelectorAll('[data-sc-expand]').forEach(b => b.addEventListener('click', () => {
    if (!state.scOpenAssign) state.scOpenAssign = {};
    const id = b.dataset.scExpand;
    state.scOpenAssign[id] = !state.scOpenAssign[id];
    render();
  }));
  document.querySelectorAll('[data-sc-focus]').forEach(b => b.addEventListener('click', () => {
    const a = state.assignments.find(x => x.id === b.dataset.scFocus);
    if (!a) return;
    pauseTimer();
    state.timer.boundTaskId = '';
    state.timer.boundAssignId = a.id;
    state.timer.label = a.title;
    state.timer.mode = 'work';
    const ctxPre = typeof getBrainContext === 'function' ? getBrainContext() : null;
    const sprintMins = (ctxPre && ctxPre.work.isPreShiftWindow) ? Math.min(15, state.timer.workMins || 15) : (state.timer.workMins || 25);
    state.timer.workMins = sprintMins;
    state.timer.secondsLeft = sprintMins * 60;
    state.focusSub = 'focus';
    saveState(); showToast(`Loaded "${a.title}" into Focus Timer!`); navigate('focus');
  }));
  document.getElementById('add-assign-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const title = document.getElementById('assign-title')?.value.trim();
    if (!title) { showToast('Enter an assignment title.'); return; }
    const type = document.getElementById('assign-type')?.value || 'Assignment';
    const dueDate = document.getElementById('assign-duedate')?.value || defaultDueDateIso(3);
    const newA = {
      id: 'a-' + Date.now(),
      courseId: document.getElementById('assign-course')?.value || (state.courses[0]?.id || ''),
      title,
      type,
      priority: document.getElementById('assign-prio')?.value || 'Normal',
      dueDate,
      dueDays: 0,
      estHours: Number(document.getElementById('assign-hours')?.value) || 1,
      weight: (document.getElementById('assign-weight')?.value || '').trim(),
      grade: '',
      progress: 0,
      status: 'Not Started',
      isExam: type === 'Exam',
      steps: [],
      notes: ''
    };
    newA.dueDays = getAssignDueDays(newA);
    state.assignments.unshift(newA);
    state.schoolStatusView = 'active';
    addXP(5, 'Assignment added'); render();
  });
  document.querySelectorAll('[data-prog-assign]').forEach(r => r.addEventListener('input', () => {
    const a = state.assignments.find(x => x.id === r.dataset.progAssign);
    if (!a) return;
    const val = Number(r.value);
    a.progress = val;
    if (r.nextElementSibling) r.nextElementSibling.textContent = `${val}%`;
    if (val === 100) {
      if (a.status !== 'Submitted') { a.status = 'Submitted'; addXP(20, `Submitted "${a.title}"!`); }
    } else if (val > 0) {
      a.status = 'In Progress';
    } else {
      a.status = 'Not Started';
    }
    saveState();
  }));
  document.querySelectorAll('[data-prog-assign]').forEach(r => r.addEventListener('change', () => render()));
  document.querySelectorAll('[data-sc-status]').forEach(sel => sel.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === sel.dataset.scStatus);
    if (!a) return;
    a.status = sel.value;
    if (a.status === 'Submitted') { a.progress = 100; addXP(20, `Submitted "${a.title}"!`); }
    else saveState();
    render();
  }));
  document.querySelectorAll('[data-sc-hrs]').forEach(inp => inp.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === inp.dataset.scHrs);
    if (a) { a.estHours = Number(inp.value) || 0.5; saveState(); render(); }
  }));
  document.querySelectorAll('[data-sc-break]').forEach(b => b.addEventListener('click', () => {
    const a = state.assignments.find(x => x.id === b.dataset.scBreak);
    if (!a) return;
    a.steps = autoBreakAssignment(a);
    saveState(); showToast('Split into bite-sized steps.'); render();
  }));
  document.querySelectorAll('[data-sc-step]').forEach(cb => cb.addEventListener('change', () => {
    const a = state.assignments.find(x => x.id === cb.dataset.scStep);
    if (!a || !Array.isArray(a.steps)) return;
    const si = Number(cb.dataset.scSi);
    if (a.steps[si]) a.steps[si].done = cb.checked;
    syncAssignFromSteps(a);
    saveState(); render();
  }));
  document.querySelectorAll('[data-sc-note]').forEach(ta => ta.addEventListener('input', () => {
    const a = state.assignments.find(x => x.id === ta.dataset.scNote);
    if (a) { a.notes = ta.value; saveState(); }
  }));
  document.querySelectorAll('[data-del-assign]').forEach(b => b.addEventListener('click', () => {
    const idx = state.assignments.findIndex(x => x.id === b.dataset.delAssign);
    const removed = idx >= 0 ? state.assignments[idx] : null;
    state.assignments = state.assignments.filter(x => x.id !== b.dataset.delAssign);
    saveState();
    showToast('Assignment deleted.', removed ? () => { state.assignments.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  }));

  const drawSchoolChart = () => {
    const sc = document.getElementById('study-spread-chart');
    if (!sc || !window.Chart) return;
    if (charts.school) { charts.school.destroy(); charts.school = null; }
    const spread = computeStudySpread(state.schoolFilter || 'all');
    charts.school = new Chart(sc.getContext('2d'), {
      type: 'bar',
      data: { labels: spread.map(d => d.label), datasets: [{ label: 'Minutes', data: spread.map(d => d.mins), backgroundColor: '#3b6e8c', borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });
  };
  const det = document.getElementById('school-chart-details');
  det?.addEventListener('toggle', () => { if (det.open) setTimeout(drawSchoolChart, 40); });
}

let breathInterval = null, breathRunning = false, breathPhaseIdx = 0, breathSecLeft = 0, breathCycles = 0;
const BREATH_PATTERNS = {
  sigh: { label: 'Physiological Sigh', science: 'Balban et al. (2023, Cell Reports Medicine RCT): double nasal inhale + long exhale rapidly slows heart rate & reduces acute stress.', steps: [['Inhale', 2, 1.10], ['Top-up Inhale', 1, 1.22], ['Long Exhale', 5, 0.84]] },
  box: { label: 'Box (4-4-4-4)', science: 'Zaccaro et al. (2018): paced slow breathing (~4–6 breaths/min) stabilizes HRV and autonomic arousal.', steps: [['Inhale', 4, 1.18], ['Hold', 4, 1.18], ['Exhale', 4, 0.86], ['Hold', 4, 0.86]] },
  '478': { label: '4-7-8 Calm', science: 'Zaccaro et al. (2018): prolonged exhale phase activates baroreflex and parasympathetic vagal tone.', steps: [['Inhale', 4, 1.18], ['Hold', 7, 1.18], ['Exhale', 8, 0.86]] }
};
const WB_PROMPTS = [
  'What worked today, even if tiny? What drained energy?',
  'What task am I avoiding right now, and what makes it feel heavy?',
  'What is one thing I can drop or postpone without guilt today?',
  'How does my body feel right now (jaw, shoulders, hunger, thirst)?'
];
function stopBreathing() {
  breathRunning = false;
  if (breathInterval) { clearInterval(breathInterval); breathInterval = null; }
}
function startBreathing() {
  stopBreathing();
  const pat = BREATH_PATTERNS[state.breathPattern] || BREATH_PATTERNS.box;
  breathRunning = true; breathPhaseIdx = 0; breathSecLeft = pat.steps[0][1];
  updateBreathUI();
  breathInterval = setInterval(() => {
    if (!breathRunning) return;
    breathSecLeft--;
    if (breathSecLeft <= 0) {
      breathPhaseIdx++;
      if (breathPhaseIdx >= pat.steps.length) { breathPhaseIdx = 0; breathCycles++; }
      breathSecLeft = pat.steps[breathPhaseIdx][1];
    }
    updateBreathUI();
  }, 1000);
}
function updateBreathUI() {
  const pat = BREATH_PATTERNS[state.breathPattern] || BREATH_PATTERNS.box;
  const step = pat.steps[breathPhaseIdx] || pat.steps[0];
  const lbl = document.getElementById('breath-phase-label');
  const cnt = document.getElementById('breath-sec');
  const cyc = document.getElementById('breath-cycles');
  const orb = document.getElementById('breath-orb');
  if (lbl) lbl.textContent = breathRunning ? step[0] : 'Ready';
  if (cnt) cnt.textContent = breathRunning ? `${breathSecLeft}s` : '';
  if (cyc) cyc.textContent = `${breathCycles} cycle${breathCycles === 1 ? '' : 's'}`;
  if (orb) orb.style.transform = breathRunning ? `scale(${step[2]})` : 'scale(0.95)';
}

/* -------------------------------- FOCUS -------------------------------- */
function viewFocus() {
  let sub = state.focusSub || 'focus';
  if (sub === 'learn') sub = 'workbook';
  // #4 Zen Mode hides outer navigation
  const aside = document.querySelector('aside');
  const mobNav = document.querySelector('nav[aria-label="Mobile navigation"]');
  const mobHdr = document.getElementById('mobile-header');
  const mainWrap = aside?.nextElementSibling;
  if (state.zenMode && state.activeTab === 'focus') {
    aside?.classList.add('md:hidden');
    mobNav?.classList.add('hidden');
    mobHdr?.classList.add('hidden');
    if (mainWrap) mainWrap.classList.remove('md:pl-60', 'lg:pl-64');
  } else {
    aside?.classList.remove('md:hidden');
    mobNav?.classList.remove('hidden');
    mobHdr?.classList.remove('hidden');
    if (mainWrap) mainWrap.classList.add('md:pl-60', 'lg:pl-64');
  }

  if (state.zenMode && sub === 'focus') {
    return `<div class="min-h-[82vh] flex flex-col items-center justify-center max-w-xl mx-auto">${renderWelFocus(true)}</div>`;
  }

  return `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div><h2 class="text-2xl font-bold tracking-tight">Wellness</h2><p class="text-sm text-muted">Evidence-based timer, ambient noise, cyclic sighing, CBT/DBT reset &amp; symptom tracking. <button type="button" data-open-evidence="ADHD" class="text-accent font-semibold hover:underline">Science</button></p></div>
        ${subTabs([['focus', 'Focus Timer'], ['reset', 'Breathe & Reset'], ['workbook', 'Workbook'], ['cycle', 'Cycle']], sub, 'data-foc-sub')}
      </div>
      ${sub === 'focus' ? renderWelFocus(false) : sub === 'reset' ? renderWelReset() : sub === 'workbook' ? renderWelWorkbook() : renderWelCycle()}
    </div>`;
}

function renderWelFocus(zen = false) {
  const total = (state.timer.mode === 'work' ? state.timer.workMins : state.timer.breakMins) * 60;
  const circ = 2 * Math.PI * 88;
  const offset = circ * (1 - (total > 0 ? state.timer.secondsLeft / total : 0));
  const openTasks = state.tasks.filter(t => !t.done);
  const todayKey = new Date().toISOString().slice(0, 10);
  const todaySprints = state.focusHistory.filter(h => (h.date || '').slice(0, 10) === todayKey);
  const todayMins = todaySprints.reduce((a, b) => a + (Number(b.minutes) || 0), 0);
  const volPct = Math.round((typeof state.timer.volume === 'number' ? state.timer.volume : 0.16) * 100);

  if (zen) {
    return `
      <div class="w-full card p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
        <div class="w-full flex justify-between items-center">
          <span class="text-xs font-bold uppercase tracking-wider text-accent">Zen Mode</span>
          <button id="toggle-zen" class="px-3 py-1.5 rounded-lg text-xs font-semibold surface-muted flex items-center gap-1"><i data-lucide="minimize-2" class="w-3.5 h-3.5"></i>Exit Zen</button>
        </div>
        <div class="text-sm font-semibold w-full max-w-full px-2 break-words text-center leading-snug">${escapeHtml(state.timer.label)}</div>
        ${state.timer.intention ? `<div class="text-xs text-muted italic">"${escapeHtml(state.timer.intention)}"</div>` : ''}
        <div class="relative w-56 h-56 flex items-center justify-center">
          <svg class="w-56 h-56 -rotate-90" viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" stroke-width="10" class="text-slate-200 dark:text-slate-700" /><circle id="timer-progress-ring" cx="100" cy="100" r="88" fill="none" stroke="${state.timer.mode === 'work' ? '#3b6e8c' : '#4d8b7a'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" style="transition: stroke-dashoffset 0.5s linear;" /></svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center"><div id="timer-display" class="text-5xl font-bold tabular-nums">${formatTime(state.timer.secondsLeft)}</div><div class="text-xs text-muted mt-1">${state.timer.mode === 'work' ? 'Focus Sprint' : 'Gentle Break'}</div></div>
        </div>
        <div class="flex items-center gap-3">
          <button id="t-reset" class="p-3 rounded-xl surface-muted"><i data-lucide="rotate-ccw" class="w-5 h-5"></i></button>
          <button id="t-toggle" class="px-8 py-3 rounded-xl text-sm font-semibold bg-accent text-white flex items-center gap-2"><i data-lucide="${state.timer.running ? 'pause' : 'play'}" class="w-4 h-4"></i><span>${state.timer.running ? 'Pause' : 'Start'}</span></button>
          <button id="t-skip" class="p-3 rounded-xl surface-muted"><i data-lucide="skip-forward" class="w-5 h-5"></i></button>
        </div>
        <div class="flex flex-wrap justify-center gap-2 pt-2">
          ${[['off', 'Mute'], ['brown', 'Brown'], ['pink', 'Pink'], ['rain', 'Rain']].map(([id, lbl]) => `<button data-noise="${id}" class="px-3 py-1 rounded-full text-xs font-semibold border ${state.timer.noise === id ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted'}">${lbl}</button>`).join('')}
        </div>
      </div>`;
  }

  return `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Main Timer Card -->
      <section class="card p-5 sm:p-6 lg:col-span-2 flex flex-col items-center text-center">
        <div class="w-full flex flex-wrap items-center justify-between gap-2 mb-4">
          <div class="flex flex-wrap gap-1.5">${[[5, 1, 'Just Start'], [15, 3, '15/3'], [25, 5, '25/5'], [45, 10, '45/10']].map(([w, b, lbl]) => `<button data-preset="${w},${b},${lbl}" class="px-3 py-1.5 rounded-full text-xs font-semibold border ${state.timer.workMins === w ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted'}">${lbl}</button>`).join('')}</div>
          <button id="toggle-zen" class="px-3 py-1.5 rounded-lg text-xs font-semibold surface-muted hover:opacity-80 flex items-center gap-1"><i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>Zen Mode</button>
        </div>

        ${(() => {
          const b = getBrainContext();
          if (b.work.isPreShiftWindow) return `<div class="w-full mb-3 px-3 py-1.5 rounded-xl bg-warm-500/15 text-warm-600 dark:text-amber-300 text-[11px] font-semibold">Pre-shift mode: leave by ${escapeHtml(b.work.leaveTime)} — 5m or 15m sprints fit best right now.</div>`;
          if (b.recovery.sleepLow || b.recovery.lowEnergy) return `<div class="w-full mb-3 px-3 py-1.5 rounded-xl bg-accent-soft text-accent text-[11px] font-semibold">Low-recovery mode: try a 5m "Just Start" sprint with gentle breaks.</div>`;
          return '';
        })()}
        <!-- #1 Task Picker + 1-line Intention -->
        <div class="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 text-left">
          <select id="focus-task-select" class="px-3 py-2 rounded-xl text-xs font-medium">
            <option value="">Focus freely (no linked task)</option>
            ${openTasks.map(t => `<option value="${t.id}" ${state.timer.boundTaskId === t.id ? 'selected' : ''}>${escapeHtml(t.title)} (~${t.minutes}m)</option>`).join('')}
          </select>
          <input id="focus-intention" type="text" value="${escapeHtml(state.timer.intention || '')}" placeholder="Tiny first move (e.g. write 3 bullets)..." class="px-3 py-2 rounded-xl text-xs" />
        </div>

        <div class="text-xs font-semibold uppercase text-muted mb-0.5">${state.timer.mode === 'work' ? 'Focus Sprint' : 'Gentle Break'}</div>
        <div class="text-sm font-semibold mb-3 w-full max-w-full px-2 break-words text-center leading-snug">${escapeHtml(state.timer.label)}</div>

        <div class="relative w-52 h-52 flex items-center justify-center mb-4">
          <svg class="w-52 h-52 -rotate-90" viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" stroke-width="10" class="text-slate-200 dark:text-slate-700" /><circle id="timer-progress-ring" cx="100" cy="100" r="88" fill="none" stroke="${state.timer.mode === 'work' ? '#3b6e8c' : '#4d8b7a'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" style="transition: stroke-dashoffset 0.5s linear;" /></svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center"><div id="timer-display" class="text-4xl font-bold tabular-nums">${formatTime(state.timer.secondsLeft)}</div><div class="text-xs text-muted mt-1">${state.timer.running ? 'Running' : 'Ready'}</div></div>
        </div>

        <div class="flex items-center gap-3 mb-4">
          <button id="t-reset" class="p-3 rounded-xl surface-muted" title="Reset"><i data-lucide="rotate-ccw" class="w-5 h-5"></i></button>
          <button id="t-toggle" class="px-8 py-3 rounded-xl text-sm font-semibold bg-accent text-white flex items-center gap-2"><i data-lucide="${state.timer.running ? 'pause' : 'play'}" class="w-4 h-4"></i><span>${state.timer.running ? 'Pause' : 'Start Focus'}</span></button>
          <button id="t-skip" class="p-3 rounded-xl surface-muted" title="Switch work/break"><i data-lucide="skip-forward" class="w-5 h-5"></i></button>
        </div>

        <!-- #2 Custom Duration + Auto-Break -->
        <div class="w-full pt-3 border-t border-theme flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-1.5">
            <span class="text-muted">Custom:</span>
            <input id="custom-mins" type="number" min="1" max="120" value="${state.timer.workMins}" class="w-16 px-2 py-1 rounded-lg text-xs" />
            <span class="text-muted">m</span>
            <button id="apply-custom-mins" class="px-2.5 py-1 rounded-lg font-semibold surface-muted hover:opacity-80">Set</button>
          </div>
          <label class="inline-flex items-center gap-1.5 text-muted cursor-pointer">
            <input id="toggle-auto-break" type="checkbox" ${state.timer.autoBreak ? 'checked' : ''} class="rounded" />
            <span>Auto-start break</span>
          </label>
        </div>
      </section>

      <!-- Right Column: Consolidated Focus Toolkit (Ambient Sound + Parking Lot) -->
      <section class="space-y-4">
        <div class="card p-4 space-y-3.5">
          <div>
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-sm font-bold">Ambient Sound</h3>
              <button type="button" id="test-chime" class="text-[11px] font-semibold text-accent hover:underline">Test chime</button>
            </div>
            <div class="grid grid-cols-4 gap-1.5 mb-2.5">
              ${[['off', 'Off'], ['brown', 'Brown'], ['pink', 'Pink'], ['rain', 'Rain']].map(([id, lbl]) => `<button type="button" data-noise="${id}" class="py-1.5 rounded-xl text-xs font-semibold border transition ${state.timer.noise === id ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted'}">${lbl}</button>`).join('')}
            </div>
            <div class="flex items-center gap-2 text-xs text-muted">
              <i data-lucide="volume-2" class="w-3.5 h-3.5 shrink-0"></i>
              <input id="noise-vol" type="range" min="2" max="35" value="${volPct}" class="flex-1" />
              <span id="noise-vol-lbl" class="w-8 text-right tabular-nums">${volPct}%</span>
            </div>
          </div>

          <div class="pt-3 border-t border-theme space-y-2">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold">Parking Lot</h3>
              <span class="text-[10px] text-muted">Cognitive offloading</span>
            </div>
            <textarea id="parking-lot" rows="2" placeholder="Drop stray thoughts here instead of breaking focus..." class="w-full p-2.5 rounded-xl text-xs resize-none">${escapeHtml(state.parkingLot || '')}</textarea>
            <div class="flex gap-2">
              <button type="button" id="pl-send" class="flex-1 py-1.5 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent">Send to Tasks</button>
              <button type="button" id="pl-clear" class="px-3 py-1.5 rounded-lg text-[11px] font-semibold surface-muted">Clear</button>
            </div>
          </div>
        </div>

        <!-- #10 Sprint Stats + History -->
        <div class="card p-4">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-sm font-bold">Today: ${todayMins}m (${todaySprints.length})</h3>
            ${state.focusHistory.length ? `<button id="clear-sprints" class="text-[11px] text-muted hover:text-terra-500">Clear</button>` : ''}
          </div>
          <div class="space-y-1.5 max-h-36 overflow-y-auto">
            ${state.focusHistory.length === 0 ? `<p class="text-xs text-muted">No sprints yet.</p>` : state.focusHistory.slice(0, 6).map(h => `<div class="flex justify-between text-xs p-2 rounded-lg surface-muted"><span class="truncate pr-2">${escapeHtml(h.label)}</span><span class="font-semibold text-accent">${h.minutes}m</span></div>`).join('')}
          </div>
        </div>
      </section>
    </div>`;
}

function renderWelReset() {
  const pat = BREATH_PATTERNS[state.breathPattern] || BREATH_PATTERNS.box;
  return `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <!-- Consolidated Guided Breathing & Quick Sensory Reset -->
    <section class="card p-4 space-y-3">
      <div class="flex flex-col items-center text-center">
        <div class="flex flex-wrap justify-center gap-1.5 mb-2">
          ${Object.entries(BREATH_PATTERNS).map(([k, v]) => `<button data-breath-pat="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${state.breathPattern === k ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted'}">${v.label}</button>`).join('')}
        </div>
        <div class="w-32 h-32 flex items-center justify-center my-1">
          <div id="breath-orb" class="w-24 h-24 rounded-full bg-sage-500/25 border-2 border-sage-500/60 flex flex-col items-center justify-center transition-transform duration-1000 ease-in-out" style="transform: scale(0.95);">
            <span id="breath-phase-label" class="text-xs font-bold text-sage-600 dark:text-emerald-300">Ready</span>
            <span id="breath-sec" class="text-base font-bold tabular-nums text-sage-600 dark:text-emerald-300"></span>
          </div>
        </div>
        <div class="flex items-center gap-3 mt-1">
          <button id="breath-toggle" class="px-4 py-1.5 rounded-xl text-xs font-semibold bg-sage-500 text-white">${breathRunning ? 'Stop' : 'Start Guided'}</button>
          <span id="breath-cycles" class="text-xs text-muted">${breathCycles} cycle${breathCycles === 1 ? '' : 's'}</span>
        </div>
        <p class="text-[11px] text-muted mt-2">${pat.steps.map(st => `${st[0]} ${st[1]}s`).join(' · ')}</p>
        ${pat.science ? `<p class="text-[10px] text-muted mt-1 max-w-xs leading-snug">${escapeHtml(pat.science)}</p>` : ''}
      </div>
      <div class="pt-3 border-t border-theme">
        <div class="text-[10px] font-bold uppercase tracking-wider text-muted mb-1.5">Quick Sensory Reset</div>
        <div class="flex flex-wrap gap-1.5">
          ${[['noise', 'Quiet / Brown Noise'], ['light', 'Dim Lights'], ['temp', 'Temp / Clothes'], ['hunger', 'Water / Snack'], ['move', 'Shake / Stretch']].map(([k, lbl]) => `
            <button data-sensory="${k}" class="py-1 px-2.5 rounded-full text-[11px] font-semibold border transition ${state.sensoryChecks[k] ? 'bg-sage-500 text-white border-sage-500' : 'border-theme surface-muted hover:opacity-85'}">${lbl}</button>
          `).join('')}
        </div>
      </div>
    </section>
    <section class="card p-4 space-y-2.5">
      <div>
        <h3 class="text-sm font-bold">Emotional &amp; Rejection-Sensitivity Reset</h3>
        <p class="text-[11px] text-muted mt-0.5">Affect Labeling (Lieberman et al., 2007) + CBT Cognitive Reappraisal &amp; DBT "Check the Facts".</p>
      </div>
      <input id="rsd-f" type="text" value="${escapeHtml(state.rsdState.feeling)}" placeholder="1. What are you feeling?" class="w-full px-3 py-2 rounded-xl text-sm" />
      <textarea id="rsd-t" rows="2" placeholder="2. What story is your brain telling?" class="w-full px-3 py-2 rounded-xl text-sm">${escapeHtml(state.rsdState.thought)}</textarea>
      <textarea id="rsd-r" rows="2" placeholder="3. A kinder, grounded possibility" class="w-full px-3 py-2 rounded-xl text-sm">${escapeHtml(state.rsdState.reframe)}</textarea>
      <button id="rsd-save" class="w-full py-2 rounded-xl text-xs font-semibold bg-plum-500 text-white">Save Reset to History (+15 XP)</button>
    </section>
  </div>`;
}


function renderWelWorkbook() {
  const prompt = WB_PROMPTS[(state.wbPromptIdx || 0) % WB_PROMPTS.length];
  const filt = state.wbFilter || 'all';
  const shown = filt === 'all' ? state.reflections : state.reflections.filter(r => r.type === filt);
  return `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <section class="card p-4 space-y-2.5">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-bold">Executive-Function Workbook</h3>
        <button id="wb-next-prompt" class="text-xs font-semibold text-accent hover:underline">New prompt</button>
      </div>
      <div class="p-2.5 rounded-xl surface-muted text-xs font-medium">${escapeHtml(prompt)}</div>
      <textarea id="wb-text" rows="3" placeholder="Write freely — zero perfection needed..." class="w-full p-3 rounded-xl text-sm"></textarea>
      <button id="wb-save" class="px-4 py-2 rounded-xl text-xs font-semibold bg-accent text-white">Save Reflection (+10 XP)</button>
    </section>
    <section class="card p-4 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-bold">Reflections (${shown.length})</h3>
        <div class="flex gap-1">${[['all', 'All'], ['RSD Reset', 'RSD'], ['Workbook', 'Workbook']].map(([k, lbl]) => `<button data-wb-filt="${k}" class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${filt === k ? 'bg-accent text-white' : 'surface-muted text-muted'}">${lbl}</button>`).join('')}</div>
      </div>
      <div class="space-y-1.5 max-h-56 overflow-y-auto">${shown.length === 0 ? `<p class="text-xs text-muted">No entries match this filter yet.</p>` : shown.map(r => { const rType = r.type || 'Reflection'; const rText = (r.text || r.content || r.note || r.body || r.summary || r.feeling || '').trim(); return `<div class="p-2.5 rounded-xl surface-muted"><div class="flex justify-between items-center text-[11px] text-muted mb-0.5"><span class="font-semibold text-accent">${escapeHtml(rType)}</span><div class="flex items-center gap-2"><span>${escapeHtml(r.date || '')}</span><button data-del-ref="${escapeHtml(r.id || '')}" class="hover:text-terra-500" title="Delete reflection"><i data-lucide="x" class="w-3.5 h-3.5"></i></button></div></div><p class="text-xs leading-snug ${rText ? '' : 'italic text-muted'}">${rText ? escapeHtml(rText) : '(No note text saved — imported date-only entry)'}</p></div>`; }).join('')}</div>
    </section>
    <details class="card lg:col-span-2">
      <summary class="px-5 py-3.5 flex items-center justify-between cursor-pointer list-none select-none text-sm font-bold">
        <span>Quick Strategies &amp; Micro-Actions (${LEARN_MODULES.length})</span>
        <span class="text-[11px] font-normal text-muted">Add to Tasks or start a 5-min sprint</span>
      </summary>
      <div class="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 gap-3">
        ${LEARN_MODULES.map(m => {
          const added = (state.tasks || []).some(t => !t.done && t.title === m.microAction);
          return `<div class="p-3.5 rounded-xl surface-muted flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-xs font-bold">${escapeHtml(m.title)}</h4>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent">${escapeHtml(m.tag)}</span>
            </div>
            <p class="text-[11px] text-muted leading-snug flex-1">${escapeHtml(m.summary)}</p>
            <div class="text-[11px] font-medium pt-1 border-t border-theme">${escapeHtml(m.microAction)} <span class="text-muted">(${m.mins}m)</span></div>
            <div class="flex gap-1.5">
              <button type="button" data-add-learn-task="${m.id}" class="flex-1 py-1.5 rounded-lg text-[11px] font-semibold ${added ? 'bg-sage-500/15 text-sage-600' : 'bg-accent text-white'}">${added ? '✓ In Tasks' : '+ Add to Tasks'}</button>
              <button type="button" data-start-learn-focus="${m.id}" class="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent">Start ${m.mins}m</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </details>
  </div>`;
}

/* ---------------- APPLE HEALTH BRIDGE (On-Device Import & iOS Shortcut Sync) ---------------- */
const CYCLE_SYMPTOM_OPTIONS = ['Cramps', 'Fatigue', 'Brain Fog', 'Med Feels Weaker', 'Mood Dip', 'Headache', 'Good Energy'];

function ensureCycleProfile() {
  if (!state.cycleProfile || typeof state.cycleProfile !== 'object') {
    state.cycleProfile = { lastPeriodStart: '', cycleLength: 28, periodLength: 5, periodStarts: [], todaySymptoms: [] };
  }
  if (!Array.isArray(state.cycleProfile.periodStarts)) state.cycleProfile.periodStarts = [];
  if (!Array.isArray(state.cycleProfile.todaySymptoms)) state.cycleProfile.todaySymptoms = [];
  return state.cycleProfile;
}

// ACOG / FIGO physiology: luteal phase averages ~14 days, so ovulation window centers around (cycleLength - 14)
function computeCyclePhaseFromStart(startDateStr, cycleLen = 28, periodLen = 5) {
  if (!startDateStr) return null;
  const parts = String(startDateStr).slice(0, 10).split('-').map(Number);
  const start = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date(startDateStr);
  if (isNaN(start.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cLen = Math.max(21, Math.min(45, Number(cycleLen) || 28));
  const pLen = Math.max(2, Math.min(10, Number(periodLen) || 5));
  const diffDays = Math.floor((today - start) / 86400000);
  if (diffDays < 0) return null;
  const cycleDay = (diffDays % cLen) + 1;
  const daysUntilNext = cLen - cycleDay + 1;
  const ovulCenter = Math.max(pLen + 2, cLen - 14);
  const ovulStart = Math.max(pLen + 1, ovulCenter - 1);
  const ovulEnd = Math.min(cLen - 2, ovulCenter + 1);
  let phase = 'luteal';
  if (cycleDay <= pLen) phase = 'menstrual';
  else if (cycleDay < ovulStart) phase = 'follicular';
  else if (cycleDay <= ovulEnd) phase = 'ovulatory';
  const isLateLuteal = phase === 'luteal' && daysUntilNext <= 5;
  return { phase, cycleDay, cycleLength: cLen, periodLength: pLen, daysUntilNext, isLateLuteal };
}

function getEffectiveCycleLength() {
  const cp = ensureCycleProfile();
  const starts = [...new Set(cp.periodStarts.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  if (starts.length >= 2) {
    const gaps = [];
    for (let i = 1; i < starts.length; i++) {
      const a = new Date(starts[i - 1] + 'T00:00:00');
      const b = new Date(starts[i] + 'T00:00:00');
      const g = Math.round((b - a) / 86400000);
      if (g >= 21 && g <= 45) gaps.push(g);
    }
    if (gaps.length) {
      const avg = Math.round(gaps.reduce((x, y) => x + y, 0) / gaps.length);
      return { length: avg, isPersonalAvg: true, sampleCount: gaps.length };
    }
  }
  return { length: Math.max(21, Math.min(45, Number(cp.cycleLength) || 28)), isPersonalAvg: false, sampleCount: 0 };
}

function getCycleStatus() {
  const cp = ensureCycleProfile();
  const eff = getEffectiveCycleLength();
  const calc = cp.lastPeriodStart ? computeCyclePhaseFromStart(cp.lastPeriodStart, eff.length, cp.periodLength) : null;
  if (calc) state.cyclePhase = calc.phase;
  const activePhase = state.cyclePhase || (calc ? calc.phase : 'follicular');
  const highFrictionSymptoms = (cp.todaySymptoms || []).filter(sym => ['Cramps', 'Fatigue', 'Brain Fog', 'Med Feels Weaker', 'Mood Dip', 'Headache'].includes(sym));
  return {
    configured: Boolean(calc),
    phase: activePhase,
    cycleDay: calc ? calc.cycleDay : null,
    cycleLength: eff.length,
    isPersonalAvg: eff.isPersonalAvg,
    daysUntilNext: calc ? calc.daysUntilNext : null,
    isLateLuteal: calc ? calc.isLateLuteal : false,
    highFrictionSymptoms,
    todaySymptoms: cp.todaySymptoms || []
  };
}

function applyImportedBodyMetrics(entries, sourceLabel = 'Apple Health') {
  if (!Array.isArray(entries) || !entries.length) return 0;
  if (!Array.isArray(state.bodyProgress)) state.bodyProgress = [];
  let added = 0;
  entries.slice(-12).forEach(ent => {
    const w = Number(ent.weight);
    if (!w || w < 50 || w > 600) return;
    const label = String(ent.date || new Date().toLocaleDateString()).slice(0, 16);
    const waist = ent.waist ? Number(Number(ent.waist).toFixed(1)) : '';
    const existingIdx = state.bodyProgress.findIndex(b => b.date === label);
    const rec = { date: label, weight: Number(w.toFixed(1)), waist };
    if (existingIdx >= 0) state.bodyProgress[existingIdx] = rec;
    else state.bodyProgress.push(rec);
    added++;
  });
  if (added > 0) {
    const latest = state.bodyProgress[state.bodyProgress.length - 1];
    if (latest?.weight) state.fitnessPrefs.currentWeightLb = Number(latest.weight);
    if (!state.appleHealthSync) state.appleHealthSync = { lastBody: '', lastCycle: '', source: '' };
    state.appleHealthSync.lastBody = new Date().toLocaleDateString();
    state.appleHealthSync.source = sourceLabel;
  }
  return added;
}

function ensureAppleHealthState() {
  if (!state.appleHealthSync) state.appleHealthSync = { lastBody: '', lastCycle: '', lastFood: '', source: '', foodSummary: null };
  return state.appleHealthSync;
}

function applyImportedCycleData(info, sourceLabel = 'Apple Health') {
  if (!info) return false;
  let phase = info.phase || '';
  let note = info.note || '';
  if (info.periodStart) {
    const cp = ensureCycleProfile();
    const iso = String(info.periodStart).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      cp.lastPeriodStart = iso;
      if (!cp.periodStarts.includes(iso)) cp.periodStarts.push(iso);
      cp.periodStarts.sort();
    }
    const eff = getEffectiveCycleLength();
    const calc = computeCyclePhaseFromStart(iso, eff.length, cp.periodLength);
    if (calc && !phase) {
      phase = calc.phase;
      note = note || `Synced from ${sourceLabel} (Day ${calc.cycleDay} of ${calc.cycleLength})`;
    }
  }
  if (!['menstrual', 'follicular', 'ovulatory', 'luteal'].includes(phase)) return false;
  state.cyclePhase = phase;
  if (!Array.isArray(state.cycleLog)) state.cycleLog = [];
  const dateLbl = info.date || new Date().toLocaleDateString();
  state.cycleLog.unshift({ date: dateLbl, phase, note: note || `Synced via ${sourceLabel}` });
  const ah = ensureAppleHealthState();
  ah.lastCycle = new Date().toLocaleDateString();
  ah.source = sourceLabel;
  return true;
}

function parseHealthNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (v === null || v === undefined) return 0;
  const m = String(v).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : 0;
}

function applyImportedFoodData(summary, sourceLabel = 'Apple Health') {
  if (!summary) return false;
  const cal = Math.round(parseHealthNum(summary.cal ?? summary.calories ?? summary.energy));
  const protein = Math.round(parseHealthNum(summary.protein ?? summary.proteinG));
  const carbs = Math.round(parseHealthNum(summary.carbs ?? summary.carbohydrates));
  const fat = Math.round(parseHealthNum(summary.fat ?? summary.fatTotal));
  const fiber = Math.round(parseHealthNum(summary.fiber));
  let waterOz = parseHealthNum(summary.waterOz ?? summary.water);
  if (!waterOz && summary.waterMl) waterOz = parseHealthNum(summary.waterMl) / 29.5735;
  if (!waterOz && summary.waterL) waterOz = parseHealthNum(summary.waterL) * 33.814;
  if (!waterOz && summary.waterCups) waterOz = parseHealthNum(summary.waterCups) * 8;
  waterOz = Math.round(waterOz);
  const activeBurn = Math.round(parseHealthNum(summary.activeBurn ?? summary.activeEnergy));
  const dateStr = summary.date || new Date().toISOString().slice(0, 10);
  if (cal <= 0 && protein <= 0 && carbs <= 0 && fat <= 0 && fiber <= 0 && waterOz <= 0 && activeBurn <= 0) return false;

  const ah = ensureAppleHealthState();
  ah.lastFood = new Date().toLocaleDateString();
  ah.source = sourceLabel;
  ah.foodSummary = { date: dateStr, cal, protein, carbs, fat, fiber, waterOz, activeBurn };

  if (waterOz > 0) {
    const waterCups = Math.max(1, Math.round(waterOz / 8));
    state.hydration = Math.max(Number(state.hydration) || 0, waterCups);
    if (waterOz >= 8) state.bodyCheck.water = true;
  }
  if (cal > 0 || protein > 0 || carbs > 0 || fat > 0 || fiber > 0) {
    const syncId = 'm-ah-' + dateStr;
    const entry = {
      id: syncId,
      name: `Apple Health Nutrition (${dateStr})`,
      cal, protein, carbs, fat, fiber,
      cat: 'Snacks',
      time: sourceLabel.includes('Shortcut') ? 'Shortcut' : 'Synced'
    };
    if (!Array.isArray(state.meals)) state.meals = [];
    const idx = state.meals.findIndex(m => m.id === syncId);
    if (idx >= 0) state.meals[idx] = entry;
    else state.meals.unshift(entry);
    state.bodyCheck.fed = true;
  }
  return true;
}

// Allow-listed record types per scope so huge exports (900 MB+) skip 99%+ of unrelated XML immediately
const AH_TYPE_ALLOWLIST = {
  body: ['HKQuantityTypeIdentifierBodyMass', 'HKQuantityTypeIdentifierWaistCircumference'],
  cycle: ['HKCategoryTypeIdentifierMenstrualFlow'],
  food: [
    'HKQuantityTypeIdentifierDietaryEnergyConsumed',
    'HKQuantityTypeIdentifierDietaryProtein',
    'HKQuantityTypeIdentifierDietaryCarbohydrates',
    'HKQuantityTypeIdentifierDietaryFatTotal',
    'HKQuantityTypeIdentifierDietaryFiber',
    'HKQuantityTypeIdentifierDietaryWater',
    'HKQuantityTypeIdentifierActiveEnergyBurned'
  ]
};

function createAppleHealthXmlAccumulator(scope) {
  const cutoffIso = new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10);
  const weightByDay = {};
  const waistByDay = {};
  const flowDaysSet = new Set();
  const foodByDay = {};
  let matched = 0;

  const processRecordTag = (tag) => {
    const tMatch = tag.match(/type="([^"]+)"/);
    if (!tMatch) return;
    const type = tMatch[1];
    const dMatch = tag.match(/startDate="(\d{4}-\d{2}-\d{2})/);
    if (!dMatch) return;
    const day = dMatch[1];

    if (scope === 'body') {
      if (type !== 'HKQuantityTypeIdentifierBodyMass' && type !== 'HKQuantityTypeIdentifierWaistCircumference') return;
      const vMatch = tag.match(/value="([\d.]+)"/);
      if (!vMatch) return;
      let val = Number(vMatch[1]);
      if (!Number.isFinite(val)) return;
      const uMatch = tag.match(/unit="([^"]+)"/);
      const unit = (uMatch ? uMatch[1] : '').toLowerCase();
      if (type === 'HKQuantityTypeIdentifierBodyMass') {
        if (unit === 'kg') val *= 2.20462;
        weightByDay[day] = Number(val.toFixed(1));
      } else {
        if (unit === 'cm') val /= 2.54;
        else if (unit === 'm') val *= 39.3701;
        waistByDay[day] = Number(val.toFixed(1));
      }
      matched++;
    } else if (scope === 'cycle') {
      if (type !== 'HKCategoryTypeIdentifierMenstrualFlow') return;
      flowDaysSet.add(day);
      matched++;
    } else if (scope === 'food') {
      if (day < cutoffIso) return;
      const vMatch = tag.match(/value="([\d.]+)"/);
      if (!vMatch) return;
      let val = Number(vMatch[1]);
      if (!Number.isFinite(val) || val <= 0) return;
      const uMatch = tag.match(/unit="([^"]+)"/);
      const unit = (uMatch ? uMatch[1] : '').toLowerCase();
      const bucket = foodByDay[day] || (foodByDay[day] = { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, waterOz: 0, activeBurn: 0 });
      if (type === 'HKQuantityTypeIdentifierDietaryEnergyConsumed') {
        if (unit === 'kj') val /= 4.184;
        bucket.cal += val;
      } else if (type === 'HKQuantityTypeIdentifierDietaryProtein') {
        bucket.protein += val;
      } else if (type === 'HKQuantityTypeIdentifierDietaryCarbohydrates') {
        bucket.carbs += val;
      } else if (type === 'HKQuantityTypeIdentifierDietaryFatTotal') {
        bucket.fat += val;
      } else if (type === 'HKQuantityTypeIdentifierDietaryFiber') {
        bucket.fiber += val;
      } else if (type === 'HKQuantityTypeIdentifierDietaryWater') {
        if (unit === 'ml') val /= 29.5735;
        else if (unit === 'l') val *= 33.814;
        else if (unit.startsWith('cup')) val *= 8;
        else if (unit.startsWith('pt')) val *= 16;
        bucket.waterOz += val;
      } else if (type === 'HKQuantityTypeIdentifierActiveEnergyBurned') {
        if (unit === 'kj') val /= 4.184;
        bucket.activeBurn += val;
      } else {
        return;
      }
      matched++;
    }
  };

  const allow = AH_TYPE_ALLOWLIST[scope] || AH_TYPE_ALLOWLIST.body;
  const feedChunk = (chunkText) => {
    // Fast pre-scan: skip entire chunk if none of the allow-listed types appear
    let hasAny = false;
    for (let i = 0; i < allow.length; i++) {
      if (chunkText.indexOf(allow[i]) !== -1) { hasAny = true; break; }
    }
    if (!hasAny) return;
    // Scan only <Record ...> tags that contain an allow-listed identifier
    for (let i = 0; i < allow.length; i++) {
      const needle = allow[i];
      let pos = 0;
      while ((pos = chunkText.indexOf(needle, pos)) !== -1) {
        const start = chunkText.lastIndexOf('<Record', pos);
        const end = chunkText.indexOf('>', pos);
        if (start !== -1 && end !== -1 && start < pos) {
          processRecordTag(chunkText.slice(start, end + 1));
        }
        pos += needle.length;
      }
    }
  };

  const finalize = () => {
    if (scope === 'body') {
      const days = Object.keys(weightByDay).sort().slice(-12);
      const count = applyImportedBodyMetrics(days.map(day => ({ date: day, weight: weightByDay[day], waist: waistByDay[day] || '' })), 'Apple Health XML');
      return count > 0 ? { ok: true, msg: `Imported ${count} Apple Health body record${count > 1 ? 's' : ''} (${matched} matched)!` } : { ok: false, msg: 'No Body Mass records found in this XML.' };
    }
    if (scope === 'cycle') {
      const uniq = [...flowDaysSet].sort();
      if (!uniq.length) return { ok: false, msg: 'No Menstrual Flow records found in this XML.' };
      let latestStart = uniq[uniq.length - 1];
      for (let i = uniq.length - 2; i >= 0; i--) {
        const gap = (new Date(uniq[i + 1]) - new Date(uniq[i])) / 86400000;
        if (gap <= 3) latestStart = uniq[i];
        else break;
      }
      const ok = applyImportedCycleData({ periodStart: latestStart, date: latestStart, note: `Imported from Apple Health XML (${uniq.length} flow logs)` }, 'Apple Health XML');
      return ok ? { ok: true, msg: `Cycle synced from Apple Health (${state.cyclePhase})!` } : { ok: false, msg: 'Could not compute cycle phase.' };
    }
    // food scope: pick today if present, otherwise most recent day with nutrition or burn logs
    const days = Object.keys(foodByDay).sort();
    if (!days.length) return { ok: false, msg: 'No recent nutrition, water, or active energy records found in the last 45 days.' };
    const todayIso = new Date().toISOString().slice(0, 10);
    const chosenDay = foodByDay[todayIso] ? todayIso : days[days.length - 1];
    const ok = applyImportedFoodData({ date: chosenDay, ...foodByDay[chosenDay] }, 'Apple Health XML');
    return ok ? { ok: true, msg: `Food & hydration synced from ${chosenDay} (${matched} records scanned)!` } : { ok: false, msg: 'Could not import nutrition totals.' };
  };

  return { feedChunk, finalize, getMatched: () => matched };
}

// Memory-safe streaming reader for huge Apple Health exports (supports 931.9 MB+ files without crashing Safari/Chrome)
async function streamParseAppleHealthFile(file, scope, onProgress, abortSignal) {
  const totalBytes = file.size || 1;
  const CHUNK_BYTES = 4 * 1024 * 1024; // 4 MB slice keeps peak RAM minimal even on 1 GB+ exports
  const acc = createAppleHealthXmlAccumulator(scope);
  let carry = '';
  let bytesRead = 0;

  if (typeof file.stream === 'function' && typeof TextDecoder === 'function') {
    const reader = file.stream().getReader();
    const decoder = new TextDecoder('utf-8');
    try {
      while (true) {
        if (abortSignal?.aborted) { try { await reader.cancel(); } catch (_) {} return { ok: false, cancelled: true, msg: 'Import cancelled.' }; }
        const { value, done } = await reader.read();
        if (done) break;
        bytesRead += value.byteLength;
        const text = carry + decoder.decode(value, { stream: true });
        const lastGt = text.lastIndexOf('>');
        if (lastGt !== -1) {
          acc.feedChunk(text.slice(0, lastGt + 1));
          carry = text.slice(lastGt + 1);
          // Safety cap on carry buffer in case of malformed XML
          if (carry.length > 65536) carry = carry.slice(-4096);
        } else {
          carry = text.slice(-4096);
        }
        if (onProgress) onProgress(bytesRead, totalBytes, acc.getMatched());
        // Yield briefly to UI thread every chunk so progress bar stays responsive
        await new Promise(r => setTimeout(r, 0));
      }
      const tail = carry + decoder.decode();
      if (tail) acc.feedChunk(tail);
    } catch (err) {
      return { ok: false, msg: 'Could not stream this file — try the iOS Shortcut link for instant sync.' };
    }
  } else {
    // Sequential Blob.slice() fallback for older browsers (never calls readAsText on whole file)
    while (bytesRead < totalBytes) {
      if (abortSignal?.aborted) return { ok: false, cancelled: true, msg: 'Import cancelled.' };
      const end = Math.min(totalBytes, bytesRead + CHUNK_BYTES);
      const sliceText = await file.slice(bytesRead, end).text();
      bytesRead = end;
      const text = carry + sliceText;
      const lastGt = text.lastIndexOf('>');
      if (lastGt !== -1) {
        acc.feedChunk(text.slice(0, lastGt + 1));
        carry = text.slice(lastGt + 1);
        if (carry.length > 65536) carry = carry.slice(-4096);
      } else {
        carry = text.slice(-4096);
      }
      if (onProgress) onProgress(bytesRead, totalBytes, acc.getMatched());
      await new Promise(r => setTimeout(r, 0));
    }
    if (carry) acc.feedChunk(carry);
  }
  return acc.finalize();
}

function parseAppleHealthPayload(rawText, scope = 'body') {
  const txt = String(rawText || '').trim();
  if (!txt) return { ok: false, msg: 'Paste JSON/CSV or choose an Apple Health export file.' };

  // 1) JSON payload (e.g. Health Auto Export / iOS Shortcut)
  if (txt.startsWith('{') || txt.startsWith('[')) {
    try {
      const data = JSON.parse(txt);
      if (scope === 'body') {
        const list = Array.isArray(data) ? data : (data.entries || data.body || [data]);
        const normalized = list.map(item => ({
          date: item.date || item.startDate || new Date().toLocaleDateString(),
          weight: item.weight || item.weightLb || item.bodyMass || item.value,
          waist: item.waist || item.waistIn || ''
        }));
        const count = applyImportedBodyMetrics(normalized, 'Apple Health JSON');
        return count > 0 ? { ok: true, msg: `Imported ${count} body entr${count > 1 ? 'ies' : 'y'} from Apple Health!` } : { ok: false, msg: 'No valid weight values found in JSON.' };
      } else if (scope === 'food') {
        const ok = applyImportedFoodData({
          date: data.date || new Date().toISOString().slice(0, 10),
          cal: data.cal ?? data.calories ?? data.energy ?? 0,
          protein: data.protein ?? data.proteinG ?? 0,
          carbs: data.carbs ?? 0,
          fat: data.fat ?? 0,
          fiber: data.fiber ?? 0,
          waterOz: data.waterOz ?? data.water ?? 0,
          waterMl: data.waterMl ?? 0,
          waterL: data.waterL ?? 0,
          waterCups: data.waterCups ?? 0,
          activeBurn: data.activeBurn ?? data.activeEnergy ?? 0
        }, 'Apple Health JSON');
        return ok ? { ok: true, msg: 'Food & hydration synced from Apple Health!' } : { ok: false, msg: 'Include cal, protein, waterOz, or activeBurn in JSON.' };
      } else {
        const ok = applyImportedCycleData({
          phase: (data.phase || data.cyclePhase || '').toLowerCase(),
          periodStart: data.periodStart || data.lastPeriodStart || data.startDate || '',
          date: data.date || '',
          note: data.note || ''
        }, 'Apple Health JSON');
        return ok ? { ok: true, msg: `Cycle synced to ${state.cyclePhase}!` } : { ok: false, msg: 'Include "phase" or "periodStart" (YYYY-MM-DD) in JSON.' };
      }
    } catch (e) {
      return { ok: false, msg: 'Could not read JSON — check formatting.' };
    }
  }

  // 2) Apple Health export.xml (for small pasted XML snippets)
  if (txt.includes('<HealthData') || txt.includes('HKQuantityTypeIdentifier') || txt.includes('HKCategoryTypeIdentifier')) {
    const acc = createAppleHealthXmlAccumulator(scope);
    acc.feedChunk(txt);
    return acc.finalize();
  }

  // 3) Simple CSV / quick manual line
  if (scope === 'body') {
    const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed = [];
    lines.forEach(line => {
      if (/^date/i.test(line)) return;
      const parts = line.split(/[,\t]+/).map(s => s.trim());
      if (parts.length === 1 && !isNaN(Number(parts[0]))) {
        parsed.push({ date: new Date().toLocaleDateString(), weight: Number(parts[0]), waist: '' });
      } else if (parts.length >= 2 && !isNaN(Number(parts[1]))) {
        parsed.push({ date: parts[0], weight: Number(parts[1]), waist: parts[2] ? Number(parts[2]) : '' });
      }
    });
    const count = applyImportedBodyMetrics(parsed, 'Apple Health CSV');
    return count > 0 ? { ok: true, msg: `Imported ${count} entr${count > 1 ? 'ies' : 'y'}!` } : { ok: false, msg: 'Try format: YYYY-MM-DD, weight_lb, waist_in' };
  } else if (scope === 'food') {
    const parts = txt.split(/[,\t]+/).map(s => Number(s.trim()));
    if (parts.length >= 2 && !isNaN(parts[0])) {
      const ok = applyImportedFoodData({ cal: parts[0], protein: parts[1] || 0, waterOz: parts[2] || 0, activeBurn: parts[3] || 0 }, 'Manual Sync');
      return ok ? { ok: true, msg: 'Food & hydration synced!' } : { ok: false, msg: 'Try: cal, protein_g, water_oz, active_burn' };
    }
    return { ok: false, msg: 'Try JSON or CSV: cal, protein_g, water_oz, active_burn' };
  } else {
    const dateMatch = txt.match(/(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) {
      const ok = applyImportedCycleData({ periodStart: dateMatch[1], date: dateMatch[1] }, 'Manual Sync');
      return ok ? { ok: true, msg: `Cycle updated to ${state.cyclePhase}!` } : { ok: false, msg: 'Could not parse date.' };
    }
    const low = txt.toLowerCase();
    const matched = ['menstrual', 'follicular', 'ovulatory', 'luteal'].find(p => low.includes(p));
    if (matched) {
      const ok = applyImportedCycleData({ phase: matched }, 'Shortcut Sync');
      return ok ? { ok: true, msg: `Cycle synced to ${matched}!` } : { ok: false, msg: 'Sync failed.' };
    }
    return { ok: false, msg: 'Enter last period start date (YYYY-MM-DD) or phase name.' };
  }
}

function checkAppleHealthUrlHash() {
  try {
    const hash = window.location?.hash || '';
    const search = window.location?.search || '';
    let data = null;
    if (hash.startsWith('#health=')) {
      const raw = decodeURIComponent(hash.slice(8)).replace(/[\u201C\u201D]/g, '"');
      data = JSON.parse(raw);
    } else if (search) {
      const sp = new URLSearchParams(search);
      if (sp.has('health')) {
        data = JSON.parse(decodeURIComponent(sp.get('health')).replace(/[\u201C\u201D]/g, '"'));
      } else if (sp.has('cal') || sp.has('calories') || sp.has('protein') || sp.has('waterOz') || sp.has('water') || sp.has('waterMl') || sp.has('waterCups') || sp.has('weight') || sp.has('periodStart') || sp.has('phase')) {
        data = Object.fromEntries(sp.entries());
      }
    }
    if (!data || typeof data !== 'object') return false;
    const msgs = [];
    if (data.weight || data.weightLb) {
      const n = applyImportedBodyMetrics([{ date: data.date || new Date().toLocaleDateString(), weight: parseHealthNum(data.weight || data.weightLb), waist: data.waist ? parseHealthNum(data.waist) : '' }], 'iOS Shortcut');
      if (n) msgs.push('body weight');
    }
    if (data.phase || data.periodStart) {
      const ok = applyImportedCycleData({ phase: data.phase, periodStart: data.periodStart, date: data.date }, 'iOS Shortcut');
      if (ok) msgs.push(`cycle (${state.cyclePhase})`);
    }
    if (data.cal || data.calories || data.energy || data.protein || data.carbs || data.fat || data.fiber || data.waterOz || data.water || data.waterMl || data.waterCups || data.waterL || data.activeBurn || data.activeEnergy) {
      const ok = applyImportedFoodData(data, 'iOS Shortcut');
      if (ok) msgs.push('food & hydration');
    }
    if (msgs.length) {
      saveState();
      if (typeof showToast === 'function') showToast(`Apple Health synced: ${msgs.join(' & ')}`);
      if (window.history?.replaceState) window.history.replaceState(null, '', window.location.pathname);
      return true;
    }
  } catch (e) {}
  return false;
}

let activeAhAbort = null;

function renderAppleHealthCard(scope = 'body') {
  const ah = ensureAppleHealthState();
  const isBody = scope === 'body';
  const isFood = scope === 'food';
  const label = isBody ? 'Body' : isFood ? 'Food & Hydration' : 'Cycle';
  const last = isBody ? (ah.lastBody || '') : isFood ? (ah.lastFood || '') : (ah.lastCycle || '');
  const baseUrl = (typeof window !== 'undefined' && window.location?.origin) ? `${window.location.origin}${window.location.pathname}` : 'https://adhdlc2.vercel.app/';
  const shortcutTemplate = isBody
    ? `${baseUrl}#health={"weight":142.4,"waist":29.5}`
    : isFood
      ? `${baseUrl}#health={"cal":1450,"protein":92,"waterOz":48,"activeBurn":420}`
      : `${baseUrl}#health={"periodStart":"2026-12-20"}`;
  const placeholder = isBody
    ? 'Paste JSON, CSV (YYYY-MM-DD, weight, waist), or just weight...'
    : isFood
      ? 'Paste JSON or CSV (cal, protein_g, water_oz, active_burn)...'
      : 'Paste JSON ({"periodStart":"YYYY-MM-DD"}) or last period start date...';
  const foodBadge = (isFood && ah.foodSummary)
    ? `<div class="text-[11px] px-2.5 py-1.5 rounded-lg surface-muted border border-theme flex flex-wrap gap-x-3 gap-y-0.5">
        <span>Last Apple Health (${escapeHtml(ah.foodSummary.date)}):</span>
        <strong>${ah.foodSummary.cal} kcal</strong>
        <span>${ah.foodSummary.protein}g P</span>
        ${ah.foodSummary.waterOz ? `<span>${ah.foodSummary.waterOz} oz water</span>` : ''}
        ${ah.foodSummary.activeBurn ? `<span>${ah.foodSummary.activeBurn} kcal active</span>` : ''}
      </div>`
    : '';

  return `<details class="card">
    <summary class="px-4 py-3 flex items-center justify-between cursor-pointer list-none select-none">
      <span class="text-xs font-bold flex items-center gap-2"><i data-lucide="heart-pulse" class="w-4 h-4 text-terra-500"></i>Apple Health Sync (${label})</span>
      <span class="text-[11px] font-medium ${last ? 'text-sage-600' : 'text-muted'}">${last ? `Synced ${escapeHtml(last)}` : 'Not synced yet'}</span>
    </summary>
    <div class="px-4 pb-4 space-y-2.5 text-xs">
      <p class="text-[11px] text-muted leading-snug">Streams huge exports (even <strong>900 MB–1 GB+</strong> <code>export.xml</code>) in small chunks and keeps <strong>only ${label} records</strong> — discards everything else instantly, 100% on your device. For 1-second daily syncs, use the iOS Shortcut link.</p>
      ${foodBadge}
      <div class="flex flex-wrap items-center gap-2">
        <label class="px-3 py-1.5 rounded-lg font-semibold bg-accent-soft text-accent cursor-pointer hover:opacity-90">
          Import File (.xml / .json / .csv)
          <input type="file" accept=".xml,.json,.csv,.txt" data-ah-file="${scope}" class="hidden" />
        </label>
        <button type="button" data-ah-copy-url="${escapeHtml(shortcutTemplate)}" class="px-3 py-1.5 rounded-lg font-semibold surface-muted hover:opacity-85">Copy iOS Shortcut Link</button>
      </div>
      <div id="ah-progress-${scope}" class="hidden space-y-1 p-2.5 rounded-lg surface-muted border border-theme">
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span id="ah-progress-text-${scope}" class="truncate font-medium">Scanning export...</span>
          <button type="button" id="ah-cancel-${scope}" class="text-terra-600 font-semibold shrink-0">Cancel</button>
        </div>
        <div class="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
          <div id="ah-progress-bar-${scope}" class="h-full bg-accent rounded-full transition-all" style="width:0%"></div>
        </div>
      </div>
      <div class="flex gap-2">
        <input type="text" id="ah-paste-${scope}" placeholder="${escapeHtml(placeholder)}" class="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-xs" />
        <button type="button" data-ah-import="${scope}" class="px-3.5 py-1.5 rounded-lg font-semibold bg-accent text-white shrink-0">Sync</button>
      </div>
    </div>
  </details>`;
}

function bindAppleHealthHandlers(scope = 'body') {
  const fileInp = document.querySelector(`[data-ah-file="${scope}"]`);
  if (fileInp) {
    fileInp.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const isXmlLike = /\.xml$/i.test(f.name) || f.size > 10 * 1024 * 1024;

      if (isXmlLike) {
        if (activeAhAbort) activeAhAbort.abort();
        activeAhAbort = new AbortController();
        const progWrap = document.getElementById(`ah-progress-${scope}`);
        const progText = document.getElementById(`ah-progress-text-${scope}`);
        const progBar = document.getElementById(`ah-progress-bar-${scope}`);
        const cancelBtn = document.getElementById(`ah-cancel-${scope}`);
        progWrap?.classList.remove('hidden');
        if (cancelBtn) cancelBtn.onclick = () => activeAhAbort?.abort();

        const res = await streamParseAppleHealthFile(f, scope, (read, total, matched) => {
          const pct = Math.min(100, Math.round((read / total) * 100));
          const readMb = (read / (1024 * 1024)).toFixed(1);
          const totalMb = (total / (1024 * 1024)).toFixed(1);
          if (progBar) progBar.style.width = `${pct}%`;
          if (progText) progText.textContent = `Scanning ${pct}% (${readMb}/${totalMb} MB) · ${matched} matched`;
        }, activeAhAbort.signal);
        activeAhAbort = null;
        progWrap?.classList.add('hidden');
        fileInp.value = '';
        showToast(res.msg);
        if (res.ok) { saveState(); render(); }
      } else {
        const text = await f.text();
        fileInp.value = '';
        const res = parseAppleHealthPayload(text, scope);
        showToast(res.msg);
        if (res.ok) { saveState(); render(); }
      }
    });
  }
  document.querySelector(`[data-ah-import="${scope}"]`)?.addEventListener('click', () => {
    const val = document.getElementById(`ah-paste-${scope}`)?.value || '';
    const res = parseAppleHealthPayload(val, scope);
    showToast(res.msg);
    if (res.ok) { saveState(); render(); }
  });
  document.querySelectorAll('[data-ah-copy-url]').forEach(btn => {
    if (btn.dataset.boundAh) return;
    btn.dataset.boundAh = '1';
    btn.addEventListener('click', () => {
      const url = btn.dataset.ahCopyUrl;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => showToast('iOS Shortcut URL template copied!'));
      } else {
        showToast(url);
      }
    });
  });
}


function renderWelCycle() {
  // Grounded in ACOG/FIGO physiology, McNulty et al. (2020), Colenso-Semple et al. (2023), & Eng et al. (2024)
  const cp = ensureCycleProfile();
  const st = getCycleStatus();
  const phases = {
    menstrual: { note: 'Track cramps, sleep, or fatigue—autoregulate workout RIR & task load to how you actually feel today.', mode: 'gentle' },
    follicular: { note: 'Estrogen rises gradually. No rigid training rules required—use your normal RIR and energy check-in.', mode: 'standard' },
    ovulatory: { note: 'Mid-cycle transition (est. around cycle length minus 14 days). Continue normal training & routines, adjusting only for personal symptoms.', mode: 'standard' },
    luteal: { note: 'Late-luteal estrogen drops can increase ADHD friction or lower med effectiveness for some people (Eng et al., 2024)—extra scaffolding can help.', mode: 'gentle' }
  };
  const phaseKey = phases[st.phase] ? st.phase : 'follicular';
  const cur = phases[phaseKey];
  const recMode = st.highFrictionSymptoms.length >= 2 ? 'gentle' : cur.mode;
  const phaseCap = phaseKey.charAt(0).toUpperCase() + phaseKey.slice(1);

  return `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <section class="card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-sm font-bold">Cycle &amp; Symptom Autoregulation</h3>
          <p class="text-[11px] text-muted truncate">100% on-device · guides Workout RIR &amp; Support Mode</p>
        </div>
        <button type="button" id="btn-period-today" class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-plum-500 text-white shrink-0 hover:opacity-90">Period Started Today</button>
      </div>

      <!-- Live Cycle Status -->
      <div class="p-3 rounded-xl border ${st.configured ? 'border-plum-500/30 bg-plum-500/10' : 'border-theme surface-muted'}">
        ${st.configured ? `
          <div class="text-sm font-bold">Day ${st.cycleDay} of ${st.cycleLength} · <span class="capitalize text-plum-600 dark:text-purple-300">${phaseCap}</span>${st.isLateLuteal ? ' <span class="text-[10px] px-1.5 py-0.5 rounded-full bg-warm-500/20 text-warm-600 dark:text-amber-300 font-semibold ml-1">Late-Luteal</span>' : ''}</div>
          <div class="text-[11px] text-muted mt-0.5">Next period in <strong>${st.daysUntilNext}d</strong>${st.isPersonalAvg ? ' (personal avg)' : ' (ACOG/FIGO est.)'} · ${cur.note}</div>
        ` : `
          <div class="text-xs text-muted">Enter your <strong>Last Period Start</strong> below or tap <strong>Period Started Today</strong> to auto-track cycle day &amp; phase.</div>
        `}
      </div>

      <!-- Collapsible Cycle Dates & Length (auto-open until configured) -->
      <details class="rounded-xl surface-muted border border-theme px-3 py-2" ${!st.configured ? 'open' : ''}>
        <summary class="text-[11px] font-semibold text-muted cursor-pointer list-none select-none flex items-center justify-between">
          <span>Cycle Dates &amp; Length</span>
          <span class="text-accent">${cp.lastPeriodStart || 'Set date'} · ${cp.cycleLength || 28}d</span>
        </summary>
        <div class="grid grid-cols-3 gap-2 pt-2">
          <div>
            <label class="block text-[10px] font-semibold text-muted mb-0.5">Last Period</label>
            <input id="cy-start-date" type="date" value="${escapeHtml(cp.lastPeriodStart || '')}" class="w-full px-2 py-1 rounded-lg text-xs" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-muted mb-0.5">Cycle (d)</label>
            <input id="cy-len" type="number" min="21" max="45" value="${cp.cycleLength || 28}" class="w-full px-2 py-1 rounded-lg text-xs" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-muted mb-0.5">Period (d)</label>
            <input id="cy-plen" type="number" min="2" max="10" value="${cp.periodLength || 5}" class="w-full px-2 py-1 rounded-lg text-xs" />
          </div>
        </div>
      </details>

      <!-- Phase Override + Symptoms -->
      <div class="grid grid-cols-4 gap-1.5">${Object.keys(phases).map(p => `<button type="button" data-phase="${p}" class="py-1.5 rounded-lg text-[11px] font-semibold capitalize border ${phaseKey === p ? 'bg-plum-500 text-white border-plum-500' : 'border-theme surface-muted'}">${p}</button>`).join('')}</div>

      <div class="flex flex-wrap gap-1.5">
        ${CYCLE_SYMPTOM_OPTIONS.map(sym => {
          const on = (cp.todaySymptoms || []).includes(sym);
          return `<button type="button" data-cy-sym="${escapeHtml(sym)}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${on ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted text-muted'}">${on ? '✓ ' : ''}${escapeHtml(sym)}</button>`;
        }).join('')}
      </div>

      <textarea id="cycle-notes" rows="2" placeholder="Optional energy, sleep, or med effectiveness notes..." class="w-full p-2.5 rounded-xl text-xs">${escapeHtml(state.cycleNotes || '')}</textarea>
      <div class="flex flex-wrap gap-2">
        <button type="button" id="save-cycle" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-accent text-white">Save Check-In</button>
        <button type="button" id="sync-cycle-mode" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-accent-soft text-accent">Apply ${SUPPORT_MODES[recMode].label} Support</button>
      </div>
    </section>

    <section class="card p-4 space-y-2.5 self-start">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-bold">Cycle &amp; Symptom Log (${(state.cycleLog || []).length})</h3>
        ${cp.periodStarts.length ? `<span class="text-[11px] text-muted">${cp.periodStarts.length} period${cp.periodStarts.length === 1 ? '' : 's'} tracked</span>` : ''}
      </div>
      <div class="space-y-1.5 max-h-56 overflow-y-auto">
        ${(state.cycleLog || []).length === 0 ? `<p class="text-xs text-muted">No logs yet. Log your period start date or symptoms to build your personal pattern.</p>` : state.cycleLog.map((cl, idx) => `
          <div class="p-2 rounded-xl surface-muted text-xs space-y-1">
            <div class="flex justify-between items-center font-semibold capitalize">
              <span>${escapeHtml(cl.phase || 'Log')}${cl.cycleDay ? ` · Day ${cl.cycleDay}` : ''}</span>
              <div class="flex items-center gap-2 text-muted font-normal">
                <span>${escapeHtml(cl.date || '')}</span>
                <button type="button" data-del-cycle="${idx}" class="hover:text-terra-500" title="Delete entry"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>
              </div>
            </div>
            ${Array.isArray(cl.symptoms) && cl.symptoms.length ? `<div class="flex flex-wrap gap-1">${cl.symptoms.map(sy => `<span class="px-1.5 py-0.5 rounded-md bg-accent-soft text-accent text-[10px] font-semibold">${escapeHtml(sy)}</span>`).join('')}</div>` : ''}
            ${cl.note ? `<div class="text-muted">${escapeHtml(cl.note)}</div>` : ''}
          </div>
        `).join('')}
      </div>
      <p class="text-[10px] text-muted pt-2 border-t border-theme leading-snug"><strong>Local only:</strong> Period dates estimate Cycle Day &amp; next period; symptoms adjust Workout RIR and optional Gentle Support Mode.</p>
    </section>
    <div class="lg:col-span-2">${renderAppleHealthCard('cycle')}</div>
  </div>`;
}

function bindFocus() {
  document.querySelectorAll('[data-foc-sub]').forEach(b => b.addEventListener('click', () => { if (b.dataset.focSub !== 'reset') stopBreathing(); state.focusSub = b.dataset.focSub; saveState(); render(); }));
  document.getElementById('toggle-zen')?.addEventListener('click', () => { state.zenMode = !state.zenMode; render(); });
  document.getElementById('focus-task-select')?.addEventListener('change', e => {
    const id = e.target.value;
    state.timer.boundTaskId = id;
    const t = state.tasks.find(x => x.id === id);
    if (t) { state.timer.label = t.title; startFocusPreset(Math.min(45, Math.max(5, t.minutes || 15)), state.timer.breakMins, t.title); }
    else { state.timer.label = 'Focus Sprint'; saveState(); render(); }
  });
  document.getElementById('focus-intention')?.addEventListener('change', e => { state.timer.intention = e.target.value.trim(); saveState(); });
  document.getElementById('apply-custom-mins')?.addEventListener('click', () => {
    const m = Math.min(120, Math.max(1, Number(document.getElementById('custom-mins').value) || 25));
    startFocusPreset(m, Math.max(1, Math.round(m / 5)), state.timer.label);
  });
  document.getElementById('toggle-auto-break')?.addEventListener('change', e => { state.timer.autoBreak = e.target.checked; saveState(); });
  document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { const [w, br, lbl] = b.dataset.preset.split(','); startFocusPreset(Number(w), Number(br), state.timer.boundTaskId ? state.timer.label : lbl); }));
  document.getElementById('t-toggle')?.addEventListener('click', () => { if (state.timer.running) pauseTimer(); else { startTimerTick(); render(); } });
  document.getElementById('t-reset')?.addEventListener('click', () => { pauseTimer(); state.timer.secondsLeft = (state.timer.mode === 'work' ? state.timer.workMins : state.timer.breakMins) * 60; render(); });
  document.getElementById('t-skip')?.addEventListener('click', () => { pauseTimer(); state.timer.mode = state.timer.mode === 'work' ? 'break' : 'work'; state.timer.secondsLeft = (state.timer.mode === 'work' ? state.timer.workMins : state.timer.breakMins) * 60; render(); });
  document.querySelectorAll('[data-noise]').forEach(b => b.addEventListener('click', () => toggleNoise(b.dataset.noise)));
  document.getElementById('noise-vol')?.addEventListener('input', e => {
    const v = Number(e.target.value) / 100;
    state.timer.volume = v;
    if (noiseGain) noiseGain.gain.value = state.timer.noise === 'rain' ? v * 0.7 : v;
    const lbl = document.getElementById('noise-vol-lbl'); if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
    saveState();
  });
  document.getElementById('test-chime')?.addEventListener('click', playChime);
  document.getElementById('parking-lot')?.addEventListener('input', e => { state.parkingLot = e.target.value; saveState(); });
  document.getElementById('pl-clear')?.addEventListener('click', () => { state.parkingLot = ''; saveState(); render(); });
  document.getElementById('pl-send')?.addEventListener('click', () => {
    const lines = (state.parkingLot || '').split(/\n+/).map(l => l.replace(/^[-*•\s]+/, '').trim()).filter(Boolean);
    if (!lines.length) { showToast('Parking lot is empty.'); return; }
    lines.reverse().forEach((title, i) => state.tasks.unshift({ id: 't-' + Date.now() + '-' + i, title, minutes: 15, energy: 1, priority: 'medium', done: false, steps: [] }));
    state.parkingLot = ''; addXP(5, `Moved ${lines.length} thought(s) to Tasks`); render();
  });
  document.getElementById('clear-sprints')?.addEventListener('click', () => { state.focusHistory = []; saveState(); render(); });
  document.querySelectorAll('[data-sensory]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.sensory; state.sensoryChecks[k] = !state.sensoryChecks[k]; saveState(); render(); }));
  document.querySelectorAll('[data-breath-pat]').forEach(b => b.addEventListener('click', () => { stopBreathing(); state.breathPattern = b.dataset.breathPat; saveState(); render(); }));
  document.getElementById('breath-toggle')?.addEventListener('click', () => { if (breathRunning) { stopBreathing(); render(); } else { startBreathing(); document.getElementById('breath-toggle').textContent = 'Stop'; } });
  ['rsd-f', 'rsd-t', 'rsd-r'].forEach((id, i) => {
    const key = ['feeling', 'thought', 'reframe'][i];
    document.getElementById(id)?.addEventListener('input', e => {
      if (!state.rsdState) state.rsdState = { feeling: '', thought: '', reframe: '' };
      state.rsdState[key] = e.target.value;
      saveState();
    });
  });
  document.getElementById('rsd-save')?.addEventListener('click', () => {
    const f = (document.getElementById('rsd-f')?.value || '').trim();
    const t = (document.getElementById('rsd-t')?.value || '').trim();
    const r = (document.getElementById('rsd-r')?.value || '').trim();
    if (!f && !t && !r) { showToast('Jot at least one feeling, thought, or reframe first.'); return; }
    const parts = [];
    if (f) parts.push(`Feeling: ${f}`);
    if (t) parts.push(`Story: ${t}`);
    if (r) parts.push(`Reframe: ${r}`);
    if (!Array.isArray(state.reflections)) state.reflections = [];
    state.reflections.unshift({ id: 'ref-' + Date.now(), date: new Date().toLocaleDateString(), type: 'RSD Reset', text: parts.join(' · ') });
    state.rsdState = { feeling: '', thought: '', reframe: '' };
    saveState();
    addXP(15, 'RSD reset saved to Reflections');
    render();
  });
  document.getElementById('wb-next-prompt')?.addEventListener('click', () => { state.wbPromptIdx = ((state.wbPromptIdx || 0) + 1) % WB_PROMPTS.length; saveState(); render(); });
  document.querySelectorAll('[data-wb-filt]').forEach(b => b.addEventListener('click', () => { state.wbFilter = b.dataset.wbFilt; saveState(); render(); }));
  document.querySelectorAll('[data-del-ref]').forEach(b => b.addEventListener('click', () => {
    const idx = state.reflections.findIndex(r => r.id === b.dataset.delRef);
    const removed = idx >= 0 ? state.reflections[idx] : null;
    state.reflections = state.reflections.filter(r => r.id !== b.dataset.delRef);
    saveState();
    showToast('Reflection deleted.', removed ? () => { state.reflections.splice(idx, 0, removed); saveState(); render(); } : null);
    render();
  }));
  document.getElementById('wb-save')?.addEventListener('click', () => {
    const txt = document.getElementById('wb-text').value.trim(); if (!txt) return;
    state.reflections.unshift({ id: 'ref-' + Date.now(), date: new Date().toLocaleDateString(), type: 'Workbook', text: txt });
    document.getElementById('wb-text').value = '';
    addXP(10, 'Reflection saved'); render();
  });
  document.querySelectorAll('[data-add-learn-task]').forEach(b => b.addEventListener('click', () => {
    const m = LEARN_MODULES.find(x => x.id === b.dataset.addLearnTask); if (!m) return;
    const exists = (state.tasks || []).some(t => !t.done && t.title === m.microAction);
    if (exists) { showToast('Already in your open Tasks!'); return; }
    state.tasks.unshift({ id: 't-' + Date.now(), title: m.microAction, priority: 'medium', minutes: m.mins || 5, energy: 1, done: false, steps: [] });
    addXP(5, 'Added micro-action to Tasks!');
    render();
  }));
  document.querySelectorAll('[data-start-learn-focus]').forEach(b => b.addEventListener('click', () => {
    const m = LEARN_MODULES.find(x => x.id === b.dataset.startLearnFocus); if (!m) return;
    state.focusSub = 'focus';
    startFocusPreset(m.mins || 5, 1, m.microAction);
    saveState();
    render();
  }));
  bindAppleHealthHandlers('cycle');
  const saveCycleDateInputs = () => {
    const cp = ensureCycleProfile();
    const dt = document.getElementById('cy-start-date')?.value || '';
    const cLen = Number(document.getElementById('cy-len')?.value);
    const pLen = Number(document.getElementById('cy-plen')?.value);
    if (dt && /^\d{4}-\d{2}-\d{2}$/.test(dt)) {
      cp.lastPeriodStart = dt;
      if (!cp.periodStarts.includes(dt)) { cp.periodStarts.push(dt); cp.periodStarts.sort(); }
    }
    if (cLen >= 21 && cLen <= 45) cp.cycleLength = Math.round(cLen);
    if (pLen >= 2 && pLen <= 10) cp.periodLength = Math.round(pLen);
    const st = getCycleStatus();
    state.cyclePhase = st.phase;
    saveState();
    render();
  };
  document.getElementById('cy-start-date')?.addEventListener('change', saveCycleDateInputs);
  document.getElementById('cy-len')?.addEventListener('change', saveCycleDateInputs);
  document.getElementById('cy-plen')?.addEventListener('change', saveCycleDateInputs);
  document.getElementById('btn-period-today')?.addEventListener('click', () => {
    const cp = ensureCycleProfile();
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    cp.lastPeriodStart = todayIso;
    if (!cp.periodStarts.includes(todayIso)) { cp.periodStarts.push(todayIso); cp.periodStarts.sort(); }
    state.cyclePhase = 'menstrual';
    if (!Array.isArray(state.cycleLog)) state.cycleLog = [];
    state.cycleLog.unshift({ date: now.toLocaleDateString(), phase: 'menstrual', cycleDay: 1, symptoms: [...(cp.todaySymptoms || [])], note: 'Period started' });
    saveState();
    showToast('Period start logged for today (Day 1).');
    render();
  });
  document.querySelectorAll('[data-cy-sym]').forEach(b => b.addEventListener('click', () => {
    const cp = ensureCycleProfile();
    const sym = b.dataset.cySym;
    if (cp.todaySymptoms.includes(sym)) cp.todaySymptoms = cp.todaySymptoms.filter(x => x !== sym);
    else cp.todaySymptoms.push(sym);
    const highFriction = cp.todaySymptoms.filter(x => ['Cramps', 'Fatigue', 'Brain Fog', 'Med Feels Weaker', 'Mood Dip', 'Headache'].includes(x));
    if (highFriction.length >= 2) state.workoutCheckinMood = 'Low Battery';
    else if (cp.todaySymptoms.includes('Good Energy') && highFriction.length === 0) state.workoutCheckinMood = 'Ready';
    saveState();
    render();
  }));
  document.querySelectorAll('[data-phase]').forEach(b => b.addEventListener('click', () => { state.cyclePhase = b.dataset.phase; saveState(); render(); }));
  document.getElementById('sync-cycle-mode')?.addEventListener('click', () => {
    const st = getCycleStatus();
    const map = { menstrual: 'gentle', follicular: 'standard', ovulatory: 'standard', luteal: 'gentle' };
    state.supportMode = st.highFrictionSymptoms.length >= 2 ? 'gentle' : (map[st.phase] || 'standard');
    if (st.highFrictionSymptoms.length >= 1) state.workoutCheckinMood = 'Low Battery';
    else if (st.phase === 'ovulatory' || st.phase === 'follicular') state.workoutCheckinMood = 'Ready';
    saveState();
    showToast(`Applied ${SUPPORT_MODES[state.supportMode].label} support across tabs.`);
    render();
  });
  document.getElementById('save-cycle')?.addEventListener('click', () => {
    const cp = ensureCycleProfile();
    const st = getCycleStatus();
    state.cycleNotes = document.getElementById('cycle-notes')?.value.trim() || '';
    if (!Array.isArray(state.cycleLog)) state.cycleLog = [];
    state.cycleLog.unshift({
      date: new Date().toLocaleDateString(),
      phase: st.phase,
      cycleDay: st.cycleDay,
      symptoms: [...(cp.todaySymptoms || [])],
      note: state.cycleNotes
    });
    state.cycleNotes = '';
    saveState();
    addXP(5, 'Cycle check-in logged');
    render();
  });
  document.querySelectorAll('[data-del-cycle]').forEach(b => b.addEventListener('click', () => {
    const idx = Number(b.dataset.delCycle);
    if (!Array.isArray(state.cycleLog) || idx < 0 || idx >= state.cycleLog.length) return;
    state.cycleLog.splice(idx, 1);
    saveState();
    render();
  }));
}

/* -------------------------------- PROGRESS -------------------------------- */
function renderPgOverview(unlocked) {
  const lvl = Math.floor(state.momentumXP / 100) + 1;
  const inLvl = state.momentumXP % 100;
  return `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="card p-4"><div class="text-xs text-muted">Gentle Level</div><div class="text-2xl font-bold mt-1">${lvl}</div><div class="progress-bar-track h-1.5 mt-2"><div class="h-full bg-accent rounded-full" style="width:${inLvl}%"></div></div></div>
      <div class="card p-4"><div class="text-xs text-muted">Total Momentum</div><div class="text-2xl font-bold mt-1">${state.momentumXP} XP</div></div>
      <div class="card p-4"><div class="text-xs text-muted">Active Days (no shame!)</div><div class="text-2xl font-bold mt-1">${state.activeDays}d</div></div>
      <div class="card p-4"><div class="text-xs text-muted">Badges Unlocked</div><div class="text-2xl font-bold mt-1">${unlocked}/${ACHIEVEMENTS_DEF.length}</div></div>
    </div>
    <section class="card p-5"><h3 class="text-sm font-bold mb-3">Completed Wins by Area</h3><div class="relative h-60 w-full"><canvas id="progress-mix-chart"></canvas></div></section>`;
}
function getAchievementProgress(a, s) {
  if (a.id === 'xp_100') return [Math.min(100, s.momentumXP), 100, `${Math.min(100, s.momentumXP)} / 100 XP`];
  if (a.id === 'xp_250') return [Math.min(250, s.momentumXP), 250, `${Math.min(250, s.momentumXP)} / 250 XP`];
  if (a.id === 'hydrated') return [Math.min(6, s.hydration), 6, `${Math.min(6, s.hydration)} / 6 cups`];
  if (a.id === 'focus_2') return [Math.min(2, s.focusHistory.length), 2, `${Math.min(2, s.focusHistory.length)} / 2 sprints`];
  if (a.id === 'workout_1') return [Math.min(1, s.workoutLogCount), 1, `${Math.min(1, s.workoutLogCount)} / 1 workout`];
  if (a.id === 'reflect_1') return [Math.min(1, s.reflections.length), 1, `${Math.min(1, s.reflections.length)} / 1 note`];
  if (a.id === 'first_task') { const d = s.tasks.filter(t => t.done).length; return [Math.min(1, d), 1, `${Math.min(1, d)} / 1 task`]; }
  if (a.id === 'school_prog') { const mx = Math.max(0, ...s.assignments.map(x => Number(x.progress) || 0)); return [Math.min(50, mx), 50, `${Math.min(50, mx)} / 50%`]; }
  return [a.check(s) ? 1 : 0, 1, a.check(s) ? 'Done' : 'In progress'];
}

function renderPgAch() {
  return `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">${ACHIEVEMENTS_DEF.map(a => {
    const ok = a.check(state);
    const [cur, max, lbl] = getAchievementProgress(a, state);
    const pct = Math.min(100, Math.round((cur / Math.max(1, max)) * 100));
    return `<div class="card p-4 ${ok ? 'border-sage-500/50' : 'opacity-80'} space-y-2">
      <div class="w-9 h-9 rounded-xl ${ok ? 'bg-sage-500/15 text-sage-600' : 'surface-muted text-muted'} flex items-center justify-center"><i data-lucide="${a.icon}" class="w-4 h-4"></i></div>
      <div><div class="text-sm font-bold">${a.title}</div><div class="text-xs text-muted mt-0.5">${a.desc}</div></div>
      <div class="space-y-1">
        <div class="progress-bar-track h-1.5"><div class="h-full ${ok ? 'bg-sage-500' : 'bg-accent'} rounded-full" style="width:${pct}%"></div></div>
        <div class="text-[11px] font-semibold ${ok ? 'text-sage-600' : 'text-muted'}">${ok ? 'Unlocked' : lbl}</div>
      </div>
    </div>`;
  }).join('')}</div>`;
}
function renderPgRef() {
  return `<div class="space-y-3">${state.reflections.length === 0 ? `<div class="card p-6 text-center text-sm text-muted">No reflections yet.</div>` : state.reflections.map(r => `<div class="card p-4"><div class="flex justify-between text-xs text-muted mb-1"><span class="font-semibold text-accent">${escapeHtml(r.type)}</span><span>${escapeHtml(r.date)}</span></div><p class="text-sm leading-relaxed">${escapeHtml(r.text)}</p></div>`).join('')}</div>`;
}
function bindProgress() {
  document.querySelectorAll('[data-pg-sub]').forEach(b => b.addEventListener('click', () => { state.progressSub = b.dataset.pgSub; saveState(); render(); }));
  const pc = document.getElementById('progress-mix-chart');
  if (pc && window.Chart) {
    charts.prog = new Chart(pc.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Tasks Done', 'Focus Sprints', 'Meals Logged', 'Workouts', 'Reflections'],
        datasets: [{ data: [state.tasks.filter(t => t.done).length, state.focusHistory.length, state.meals.length, state.workoutLogCount, state.reflections.length], backgroundColor: ['#3b6e8c', '#4d8b7a', '#c98a3a', '#7a6896', '#5f6c7b'], borderRadius: 8 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } } }
    });
  }
}

/* -------------------------------- YOU (COACH + SETTINGS) -------------------------------- */
function viewYou() {
  const sub = state.youSub || 'coach';
  return `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2"><div><h2 class="text-2xl font-bold tracking-tight">You & Aviva Coach</h2><p class="text-sm text-muted">AI companion, calibration, evidence basis, themes &amp; backups.</p></div><button type="button" data-open-evidence="" class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-accent-soft text-accent hover:opacity-85 inline-flex items-center gap-1"><i data-lucide="book-open" class="w-3 h-3"></i>Evidence &amp; Science</button></div>
        ${subTabs([['coach', 'Coach Chat'], ['calibration', 'Calibration'], ['badges', 'Achievements'], ['settings', 'Settings & Theme']], sub, 'data-you-sub')}
      </div>
      ${sub === 'coach' ? renderYouCoach() : sub === 'calibration' ? renderYouCal() : sub === 'badges' ? renderPgAch() : renderYouSettings()}
    </div>`;
}
function renderYouCoach() {
  const chips = ['Best way to hit my goals', "I'm paralyzed — pick 1 tiny thing", 'What should I eat for my goal?', "What's due for school?"];
  return `
    <section class="card p-4 sm:p-5 flex flex-col min-h-[440px]">
      <div class="flex items-center justify-between mb-2.5 pb-2 border-b border-theme">
        <span class="text-xs font-semibold text-muted">Context-aware companion</span>
        <button id="clear-coach-chat" class="text-[11px] font-semibold text-muted hover:text-terra-500">Clear chat</button>
      </div>
      <div id="coach-chat-log" class="flex-1 space-y-3 overflow-y-auto pr-1 mb-3 max-h-[320px]">
        ${state.coachMessages.map(m => `
          <div class="flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}">
            <div class="max-w-[86%] space-y-1.5">
              <div class="px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${m.role === 'user' ? 'bg-accent text-white rounded-br-sm' : 'surface-muted rounded-bl-sm'}">${escapeHtml(m.text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</div>
              ${m.action && m.action.nav ? `<button type="button" data-coach-nav="${m.action.nav}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-accent-soft text-accent hover:opacity-85">${escapeHtml(m.action.label)} →</button>` : ''}
            </div>
          </div>`).join('')}
      </div>
      <div class="flex flex-wrap gap-1.5 mb-2.5">${chips.map(c => `<button type="button" data-coach-chip="${escapeHtml(c)}" class="text-[11px] px-2.5 py-1 rounded-full surface-muted hover:opacity-80">${escapeHtml(c)}</button>`).join('')}</div>
      <form id="coach-form" class="flex gap-2"><input id="coach-input" type="text" placeholder="Ask Aviva anything..." class="flex-1 px-3.5 py-2.5 rounded-xl text-sm" required /><button type="submit" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-accent text-white">Send</button></form>
    </section>`;
}

function renderYouCal() {
  const activeNd = state.ndProfiles || ['adhd'];
  return `<section class="card p-4 max-w-xl space-y-3">
    <div class="flex items-start justify-between gap-2">
      <div>
        <h3 class="text-sm font-bold">Saved Profile &amp; Executive-Function Tailoring</h3>
        <p class="text-[11px] text-muted">Saved locally &amp; included in JSON backups.</p>
      </div>
      <button id="btn-rerun-ob" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-accent-soft text-accent shrink-0">Onboarding</button>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <div><label class="block text-[11px] font-semibold text-muted mb-0.5">Name</label><input id="cal-name" type="text" value="${escapeHtml(state.user.name)}" class="w-full px-3 py-1.5 rounded-xl text-sm" /></div>
      <div><label class="block text-[11px] font-semibold text-muted mb-0.5">Coaching Style</label><select id="cal-style" class="w-full px-3 py-1.5 rounded-xl text-sm">${Object.entries(COACHING_STYLES).map(([k, v]) => `<option value="${k}" ${state.user.coachingStyle === k ? 'selected' : ''}>${typeof v === 'string' ? v : v.label}</option>`).join('')}</select></div>
    </div>
    <div>
      <span class="block text-[11px] font-semibold text-muted mb-1">Clinical Support Focus <span class="font-normal">(DSM-5-TR / ICD-11 traits; not diagnostic)</span></span>
      <div class="flex flex-wrap gap-1.5">
        ${Object.entries(ND_PROFILES).map(([k, p]) => {
          const on = activeNd.includes(k);
          return `<button type="button" data-cal-nd="${k}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${on ? 'bg-accent text-white border-transparent' : 'border-theme surface-muted text-muted'}">${on ? '✓ ' : ''}${p.label}</button>`;
        }).join('')}
      </div>
    </div>
    <div>
      <label class="block text-[11px] font-semibold text-muted mb-0.5">Primary Executive Function Focus <span class="font-normal">(BRIEF-A / Barkley)</span></label>
      <select id="cal-brain" class="w-full px-3 py-1.5 rounded-xl text-sm">${Object.entries(BRAIN_TYPES).map(([k, v]) => `<option value="${k}" ${(state.user.brainType || 'time_management') === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
      <p id="cal-brain-desc" class="text-[11px] text-muted mt-1 leading-snug">${escapeHtml((BRAIN_TYPES[state.user.brainType] || BRAIN_TYPES.time_management).desc)}</p>
    </div>
    <div class="grid grid-cols-2 gap-2.5">
      <div><label class="block text-[11px] font-semibold text-muted mb-0.5">Medication Check-In</label><select id="cal-med" class="w-full px-3 py-1.5 rounded-xl text-sm">${['Not logged today', 'Taken', 'Skipped / Off day', 'No meds'].map(v => `<option ${state.user.medCheck === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div><label class="block text-[11px] font-semibold text-muted mb-0.5">Sleep Goal (hrs)</label><input id="cal-sleep" type="number" step="0.5" value="${state.user.sleepGoalHrs}" class="w-full px-3 py-1.5 rounded-xl text-sm" /></div>
    </div>
    <div class="flex flex-wrap gap-2 pt-2 border-t border-theme">
      <button id="save-cal" class="px-4 py-1.5 rounded-xl text-xs font-semibold bg-accent text-white">Save Profile</button>
      <button id="cal-go-wk-setup" class="px-3 py-1.5 rounded-xl text-xs font-semibold surface-muted">Body &amp; Gym →</button>
      <button id="cal-go-meals" class="px-3 py-1.5 rounded-xl text-xs font-semibold surface-muted">Nutrition →</button>
    </div>
  </section>`;
}

function renderYouSettings() {
  const qh = state.quietHours || { enabled: true, start: '22:00', end: '08:00' };
  const itemCount = state.tasks.length + state.meals.length + state.assignments.length + (state.workoutHistory || []).length;
  return `<section class="card p-4 max-w-xl space-y-3">
    <h3 class="text-sm font-bold">Appearance, Accessibility &amp; Data</h3>
    <div class="p-2.5 rounded-xl surface-muted border border-theme flex items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="text-xs font-bold">Auto-Theme (Smart Switching)</div>
        <div class="text-[11px] text-muted truncate">${state.user.autoTheme ? (() => { const ei = getEffectiveThemeInfo(); const tm = ND_THEMES.find(x => x.id === ei.theme); return `Active: ${tm ? tm.label : ei.theme} — ${ei.reason}`; })() : 'Adapts to quiet hours, energy, dyslexia &amp; active tab'}</div>
      </div>
      <input id="set-auto-theme" type="checkbox" ${state.user.autoTheme ? 'checked' : ''} class="rounded shrink-0" />
    </div>
    <div><label class="block text-[11px] font-semibold text-muted mb-1.5">Color Theme (${ND_THEMES.length} palettes)</label><div class="grid grid-cols-3 gap-1.5">${ND_THEMES.map(t => `<button data-set-theme="${t.id}" class="p-2 rounded-xl text-left border transition ${state.user.theme === t.id ? 'border-slate-800 dark:border-white bg-accent-soft' : 'border-theme surface-muted'}"><div class="flex items-center gap-1.5 text-xs font-semibold"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${t.color}"></span><span class="truncate">${t.label}</span></div></button>`).join('')}</div></div>
    <div class="grid grid-cols-2 gap-2 text-xs">
      <label class="flex items-center justify-between p-2 rounded-lg surface-muted cursor-pointer"><span>Dark Mode</span><input id="s-dark" type="checkbox" ${state.user.darkMode ? 'checked' : ''} class="rounded" /></label>
      <label class="flex items-center justify-between p-2 rounded-lg surface-muted cursor-pointer"><span>Reduced Motion</span><input id="s-motion" type="checkbox" ${state.user.reducedMotion ? 'checked' : ''} class="rounded" /></label>
      <label class="flex items-center justify-between p-2 rounded-lg surface-muted cursor-pointer"><span>Larger Text</span><input id="s-font" type="checkbox" ${state.user.fontSize === 'large' ? 'checked' : ''} class="rounded" /></label>
      <label class="flex items-center justify-between p-2 rounded-lg surface-muted cursor-pointer"><span>Reminders</span><input id="s-notif" type="checkbox" ${state.user.notificationsEnabled ? 'checked' : ''} class="rounded" /></label>
    </div>
    <div class="p-2.5 rounded-xl surface-muted flex flex-wrap items-center justify-between gap-2">
      <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input id="s-qh-on" type="checkbox" ${qh.enabled ? 'checked' : ''} class="rounded" /><span>Quiet Hours</span></label>
      <div class="flex items-center gap-1.5 text-xs text-muted">
        <input id="s-qh-start" type="time" value="${escapeHtml(qh.start || '22:00')}" class="px-2 py-1 rounded-lg text-xs" />
        <span>–</span>
        <input id="s-qh-end" type="time" value="${escapeHtml(qh.end || '08:00')}" class="px-2 py-1 rounded-lg text-xs" />
      </div>
    </div>
    <div class="pt-2.5 border-t border-theme grid grid-cols-3 gap-2">
      <button id="export-json" class="py-1.5 rounded-xl text-xs font-semibold surface-muted">Backup</button>
      <button id="import-json" class="py-1.5 rounded-xl text-xs font-semibold surface-muted">Import</button>
      <button id="reset-json" class="py-1.5 rounded-xl text-xs font-semibold text-terra-600 bg-terra-500/15">Reset All</button>
    </div>
    <div class="text-[11px] text-muted flex flex-wrap justify-between gap-2">
      <span>Aviva · ${itemCount} local items</span>
      <span>Last backup: ${escapeHtml(state.lastBackupDate || 'Not yet')}</span>
    </div>
    <p class="text-[10px] text-muted leading-snug pt-2 border-t border-theme">Aviva is a self-guided wellness tool, not medical or mental-health care. If you're in crisis in the US, call or text <strong>988</strong> (or your local emergency number).</p>
  </section>`;
}

function bindYou() {
  document.querySelectorAll('[data-you-sub]').forEach(b => b.addEventListener('click', () => { state.youSub = b.dataset.youSub; saveState(); render(); }));
  const log = document.getElementById('coach-chat-log'); if (log) log.scrollTop = log.scrollHeight;
  document.getElementById('coach-form')?.addEventListener('submit', e => { e.preventDefault(); const i = document.getElementById('coach-input'); sendCoachPrompt(i.value); i.value = ''; });
  document.querySelectorAll('[data-coach-chip]').forEach(b => b.addEventListener('click', () => sendCoachPrompt(b.dataset.coachChip)));
  document.querySelectorAll('[data-coach-nav]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.coachNav)));
  document.getElementById('clear-coach-chat')?.addEventListener('click', () => {
    state.coachMessages = [{ role: 'assistant', text: 'Fresh start! What can I help you simplify right now?' }];
    saveState(); render();
  });
  document.getElementById('btn-rerun-ob')?.addEventListener('click', () => openOnboardingWizard(1));
  document.querySelectorAll('[data-cal-nd]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.calNd;
    let cur = [...(state.ndProfiles || ['adhd'])];
    if (cur.includes(k)) { if (cur.length > 1) cur = cur.filter(x => x !== k); }
    else cur.push(k);
    applyNdTailoring(cur);
    saveState(); render();
  }));
  document.getElementById('cal-go-wk-setup')?.addEventListener('click', () => { state.workoutSub = 'setup'; navigate('workout'); });
  document.getElementById('cal-go-meals')?.addEventListener('click', () => { state.mealsSub = 'prefs'; navigate('meals'); });
  document.getElementById('cal-brain')?.addEventListener('change', e => {
    const d = document.getElementById('cal-brain-desc');
    if (d && BRAIN_TYPES[e.target.value]) d.textContent = BRAIN_TYPES[e.target.value].desc;
  });
  document.getElementById('save-cal')?.addEventListener('click', () => {
    state.user.name = document.getElementById('cal-name').value.trim() || 'Friend';
    state.user.brainType = document.getElementById('cal-brain').value;
    state.user.coachingStyle = document.getElementById('cal-style').value;
    state.user.medCheck = document.getElementById('cal-med').value;
    state.user.sleepGoalHrs = Number(document.getElementById('cal-sleep').value) || 7.5;
    saveState(); showToast(`Profile saved for ${state.user.name}!`); render();
  });
  document.getElementById('set-auto-theme')?.addEventListener('change', e => {
    state.user.autoTheme = !!e.target.checked;
    saveState();
    const ei = getEffectiveThemeInfo();
    const tm = ND_THEMES.find(x => x.id === ei.theme);
    showToast(state.user.autoTheme ? `Auto-Theme on → ${tm ? tm.label : ei.theme} (${ei.reason})` : 'Auto-Theme paused — manual palette active.');
    render();
  });
  document.querySelectorAll('[data-set-theme]').forEach(b => b.addEventListener('click', () => {
    state.user.theme = b.dataset.setTheme;
    const wasAuto = !!state.user.autoTheme;
    if (wasAuto) state.user.autoTheme = false;
    saveState();
    if (wasAuto) showToast('Manual theme selected — Auto-Theme paused.');
    render();
  }));
  document.getElementById('s-dark')?.addEventListener('change', e => {
    state.user.darkMode = e.target.checked;
    if (state.user.autoTheme && resolveAutoTheme().darkMode !== state.user.darkMode) {
      state.user.autoTheme = false;
      showToast('Auto-Theme paused so manual Dark Mode stays active.');
    }
    saveState(); render();
  });
  document.getElementById('s-motion')?.addEventListener('change', e => { state.user.reducedMotion = e.target.checked; saveState(); applyThemeAndMotion(); });
  document.getElementById('s-font')?.addEventListener('change', e => { state.user.fontSize = e.target.checked ? 'large' : 'normal'; saveState(); applyThemeAndMotion(); });
  document.getElementById('s-notif')?.addEventListener('change', e => { state.user.notificationsEnabled = e.target.checked; saveState(); showToast('Reminder preference updated.'); });
  const syncQh = () => {
    state.quietHours = {
      enabled: !!document.getElementById('s-qh-on')?.checked,
      start: document.getElementById('s-qh-start')?.value || '22:00',
      end: document.getElementById('s-qh-end')?.value || '08:00'
    };
    saveState();
    if (state.user.autoTheme) render();
  };
  document.getElementById('s-qh-on')?.addEventListener('change', syncQh);
  document.getElementById('s-qh-start')?.addEventListener('change', syncQh);
  document.getElementById('s-qh-end')?.addEventListener('change', syncQh);
  document.getElementById('export-json')?.addEventListener('click', () => {
    const stamp = new Date().toISOString().slice(0, 10);
    state.lastBackupDate = stamp; saveState();
    const payload = { ...state, avivaBackupVersion: 3, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `aviva-backup-${stamp}.json`; a.click(); URL.revokeObjectURL(url);
    showToast(`Downloaded aviva-backup-${stamp}.json`); render();
  });
  document.getElementById('import-json')?.addEventListener('click', () => document.getElementById('import-file-input').click());
  document.getElementById('reset-json')?.addEventListener('click', () => showConfirm('Reset all Aviva data?', 'This clears local changes back to starter defaults.', () => {
    pauseTimer(); stopNoise(); stopBreathing(); stopRestTimer(); stopStretchTimer(); stopExTimer();
    if (typeof stopFoodScannerCamera === 'function') stopFoodScannerCamera();
    try { localStorage.removeItem(STORAGE_KEY); LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k)); AvivaDB.clear(); } catch (e) {}
    state = structuredClone(DEFAULT_STATE);
    state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset, { shuffle: true });
    saveState(); applyThemeAndMotion(); render(); showToast('All data reset to starter defaults.');
  }));
}

/* ========================================================================
   BOOT & GLOBAL LISTENERS
   ======================================================================== */
document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.nav)));
document.getElementById('btn-stuck-sidebar')?.addEventListener('click', openStuckModal);
document.getElementById('btn-stuck-mobile')?.addEventListener('click', openStuckModal);
document.getElementById('close-stuck-modal')?.addEventListener('click', closeStuckModal);
document.getElementById('stuck-modal')?.addEventListener('click', e => { if (e.target.id === 'stuck-modal') closeStuckModal(); });
document.getElementById('confirm-cancel')?.addEventListener('click', closeConfirm);
document.getElementById('confirm-ok')?.addEventListener('click', () => { if (confirmCallback) confirmCallback(); closeConfirm(); });
document.getElementById('close-detail-modal')?.addEventListener('click', closeDetailModal);
document.getElementById('detail-modal')?.addEventListener('click', e => { if (e.target.id === 'detail-modal') closeDetailModal(); });
document.getElementById('import-file-input')?.addEventListener('change', e => {
  const file = e.target.files?.[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      let rawStr = String(reader.result || '').replace(/^\uFEFF/, '').trim();
      rawStr = rawStr.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
      if (!rawStr.startsWith('{') && !rawStr.startsWith('[')) {
        const firstBrace = rawStr.indexOf('{');
        const lastBrace = rawStr.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) rawStr = rawStr.slice(firstBrace, lastBrace + 1);
      }
      const parsed = JSON.parse(rawStr);
      const prevSnapshot = structuredClone(state);
      const res = normalizeAndMergeState(parsed, state, { isImport: true });
      if (!res.ok) {
        showToast("That file doesn't look like an Aviva profile or backup — nothing was changed.");
        return;
      }
      pauseTimer(); stopNoise(); stopBreathing(); stopRestTimer(); stopStretchTimer(); stopExTimer();
      if (typeof stopFoodScannerCamera === 'function') stopFoodScannerCamera();
      state = res.state;
      if (!state.currentWorkout || !state.currentWorkout.length) {
        state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset);
      }
      saveState();
      applyThemeAndMotion();
      render();
      const who = state.user?.name && state.user.name !== 'Friend' ? ` for ${state.user.name}` : '';
      showToast(`Imported backup${who} (${state.tasks.length} tasks · ${state.meals.length} meals).`, () => {
        state = prevSnapshot;
        saveState();
        applyThemeAndMotion();
        render();
        showToast('Import undone — previous data restored.');
      });
    } catch (err) {
      showToast('Invalid JSON file — nothing was changed.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});
const toggleDark = () => {
  const eff = getEffectiveThemeInfo();
  state.user.darkMode = !eff.darkMode;
  if (state.user.autoTheme && resolveAutoTheme().darkMode !== state.user.darkMode) {
    state.user.autoTheme = false;
    showToast('Auto-Theme paused for manual Light/Dark switch.');
  }
  saveState(); render();
};
document.getElementById('btn-theme-desktop')?.addEventListener('click', toggleDark);
document.getElementById('btn-theme-mobile')?.addEventListener('click', toggleDark);

if (!state.currentWorkout || !state.currentWorkout.length) {
  state.currentWorkout = generateWorkoutRoundRobin(state.fitnessPrefs, state.workoutPreset);
}
syncNutritionFromBodyGoals();
// Enforce Wellness tab label & icon even if an older cached index.html is active
document.querySelectorAll('[data-nav="focus"]').forEach(btn => {
  const sp = btn.querySelector('span');
  if (sp) sp.textContent = 'Wellness';
  const ic = btn.querySelector('[data-lucide], svg');
  if (ic && ic.getAttribute && ic.getAttribute('data-lucide') !== 'heart-pulse') {
    ic.setAttribute('data-lucide', 'heart-pulse');
  }
});
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => { if (checkAppleHealthUrlHash()) render(); });
}
checkAppleHealthUrlHash();
render();

// Flush latest state on iOS PWA backgrounding / tab close
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => { if (loadedFromLocalStorage || state.onboarded) saveState(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && (loadedFromLocalStorage || state.onboarded)) saveState();
  });
}

// Recover from durable IndexedDB before deciding whether to show Onboarding
hydrateFromDurableStore().then(() => {
  if (!state.onboarded) {
    setTimeout(() => openOnboardingWizard(1), 120);
  }
});

document.addEventListener('click', (e) => { const btn = e.target.closest && e.target.closest('[data-open-evidence]'); if (btn) { e.preventDefault(); openEvidenceModal(btn.dataset.openEvidence || ''); } });
