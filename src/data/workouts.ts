import type { ExperienceLevel, WorkoutDayPlan } from '../types';

const FULL_BODY_BEGINNER: WorkoutDayPlan[] = [
  {
    id: 'fb_a',
    dayTitle: 'Full Body A',
    focus: 'Push + Squat + Core',
    estimatedMin: 45,
    exercises: [
      {
        id: 'goblet_squat',
        name: 'Goblet Squat',
        muscleGroup: 'Legs',
        sets: 3,
        reps: '10-12',
        restSec: 90,
        equipment: 'Dumbbell',
        notes: 'Keep chest tall, brace core, squat to comfortable depth.',
      },
      {
        id: 'db_bench',
        name: 'Dumbbell Bench Press',
        muscleGroup: 'Chest',
        sets: 3,
        reps: '10-12',
        restSec: 90,
        equipment: 'Dumbbells',
        notes: 'Lower with 2-second control, press without locking elbows hard.',
      },
      {
        id: 'lat_pulldown',
        name: 'Lat Pulldown / Assisted Pull-up',
        muscleGroup: 'Back',
        sets: 3,
        reps: '10-12',
        restSec: 75,
        equipment: 'Cable',
        notes: 'Pull elbows toward ribs; avoid swinging your torso.',
      },
      {
        id: 'db_shoulder_press',
        name: 'Seated DB Shoulder Press',
        muscleGroup: 'Shoulders',
        sets: 2,
        reps: '10-12',
        restSec: 60,
        equipment: 'Dumbbells',
        notes: 'Press slightly forward of ears, steady breathing.',
      },
      {
        id: 'plank',
        name: 'Forearm Plank (seconds)',
        muscleGroup: 'Core',
        sets: 3,
        reps: '30-45s',
        restSec: 45,
        equipment: 'Bodyweight',
        notes: 'Squeeze glutes and keep hips level.',
      },
    ],
  },
  {
    id: 'fb_b',
    dayTitle: 'Full Body B',
    focus: 'Hinge + Pull + Arms',
    estimatedMin: 45,
    exercises: [
      {
        id: 'rdl_db',
        name: 'Dumbbell Romanian Deadlift',
        muscleGroup: 'Hamstrings',
        sets: 3,
        reps: '10-12',
        restSec: 90,
        equipment: 'Dumbbells',
        notes: 'Hinge hips back with flat spine; feel gentle hamstring stretch.',
      },
      {
        id: 'seated_row',
        name: 'Seated Cable / DB Row',
        muscleGroup: 'Back',
        sets: 3,
        reps: '10-12',
        restSec: 75,
        equipment: 'Cable / DB',
        notes: 'Squeeze shoulder blades together for 1 second at top.',
      },
      {
        id: 'incline_pushup',
        name: 'Incline / Knee Push-ups',
        muscleGroup: 'Chest',
        sets: 3,
        reps: '8-15',
        restSec: 60,
        equipment: 'Bodyweight',
        notes: 'Keep body straight; progress to floor push-ups over time.',
      },
      {
        id: 'lateral_raise',
        name: 'Dumbbell Lateral Raises',
        muscleGroup: 'Shoulders',
        sets: 3,
        reps: '12-15',
        restSec: 60,
        equipment: 'Dumbbells',
        notes: 'Light weight, lead gently with elbows to shoulder height.',
      },
      {
        id: 'db_curl',
        name: 'Alternating Bicep Curls',
        muscleGroup: 'Arms',
        sets: 2,
        reps: '12',
        restSec: 60,
        equipment: 'Dumbbells',
        notes: 'Keep upper arms pinned close to sides.',
      },
    ],
  },
  {
    id: 'fb_c',
    dayTitle: 'Full Body C',
    focus: 'Unilateral + Conditioning',
    estimatedMin: 45,
    exercises: [
      {
        id: 'leg_press',
        name: 'Leg Press or Reverse Lunges',
        muscleGroup: 'Legs',
        sets: 3,
        reps: '10-12',
        restSec: 90,
        equipment: 'Machine / DB',
        notes: 'Push through mid-foot, keep knees tracking over toes.',
      },
      {
        id: 'db_row_onearm',
        name: 'Single-Arm Dumbbell Row',
        muscleGroup: 'Back',
        sets: 3,
        reps: '10 each',
        restSec: 60,
        equipment: 'Dumbbell',
        notes: 'Drive elbow toward hip pocket.',
      },
      {
        id: 'cable_chest_press',
        name: 'Machine Chest Press',
        muscleGroup: 'Chest',
        sets: 3,
        reps: '10-12',
        restSec: 75,
        equipment: 'Machine',
        notes: 'Controlled tempo, full range without shoulder shrug.',
      },
      {
        id: 'tricep_pushdown',
        name: 'Cable Tricep Pushdown',
        muscleGroup: 'Arms',
        sets: 3,
        reps: '12-15',
        restSec: 60,
        equipment: 'Cable',
        notes: 'Lock elbows at sides, squeeze at bottom.',
      },
      {
        id: 'dead_bug',
        name: 'Dead Bug Core Hold',
        muscleGroup: 'Core',
        sets: 3,
        reps: '10 each',
        restSec: 45,
        equipment: 'Bodyweight',
        notes: 'Keep lower back pressed gently into the mat.',
      },
    ],
  },
];

const UPPER_LOWER_INTERMEDIATE: WorkoutDayPlan[] = [
  {
    id: 'ul_upper_a',
    dayTitle: 'Upper Body A',
    focus: 'Strength — Push & Pull',
    estimatedMin: 55,
    exercises: [
      { id: 'bb_bench', name: 'Barbell / DB Bench Press', muscleGroup: 'Chest', sets: 4, reps: '6-8', restSec: 120, equipment: 'Barbell / DB', notes: 'Retract shoulder blades, drive feet into floor.' },
      { id: 'barbell_row', name: 'Bent-Over / Chest-Supported Row', muscleGroup: 'Back', sets: 4, reps: '8-10', restSec: 90, equipment: 'Barbell / DB', notes: 'Maintain neutral spine, pull cleanly to lower chest.' },
      { id: 'ohp', name: 'Overhead Shoulder Press', muscleGroup: 'Shoulders', sets: 3, reps: '8-10', restSec: 90, equipment: 'Dumbbell', notes: 'Brace abs so lower back does not arch.' },
      { id: 'lat_pull_ul', name: 'Lat Pulldown', muscleGroup: 'Back', sets: 3, reps: '10-12', restSec: 75, equipment: 'Cable', notes: 'Full stretch at top, control descent.' },
      { id: 'rope_pushdown', name: 'Tricep Rope Pushdown', muscleGroup: 'Arms', sets: 3, reps: '12-15', restSec: 60, equipment: 'Cable', notes: 'Flare rope apart at the bottom.' },
      { id: 'hammer_curl', name: 'Hammer Curls', muscleGroup: 'Arms', sets: 3, reps: '10-12', restSec: 60, equipment: 'Dumbbells', notes: 'Steady tempo, no momentum.' },
    ],
  },
  {
    id: 'ul_lower_a',
    dayTitle: 'Lower Body A',
    focus: 'Quads & Glutes',
    estimatedMin: 55,
    exercises: [
      { id: 'squat_main', name: 'Back / Goblet Squat', muscleGroup: 'Quads', sets: 4, reps: '6-8', restSec: 120, equipment: 'Barbell / DB', notes: 'Deep breath and brace before every rep.' },
      { id: 'rdl_main', name: 'Romanian Deadlift', muscleGroup: 'Hamstrings', sets: 3, reps: '8-10', restSec: 105, equipment: 'Barbell / DB', notes: 'Push hips back, bar stays close to legs.' },
      { id: 'walking_lunge', name: 'DB Walking Lunges', muscleGroup: 'Legs', sets: 3, reps: '10 each', restSec: 75, equipment: 'Dumbbells', notes: 'Smooth step, soft knee landing.' },
      { id: 'leg_curl', name: 'Seated / Lying Leg Curl', muscleGroup: 'Hamstrings', sets: 3, reps: '12-15', restSec: 60, equipment: 'Machine', notes: 'Pause briefly at peak contraction.' },
      { id: 'calf_raise', name: 'Standing Calf Raise', muscleGroup: 'Calves', sets: 4, reps: '12-15', restSec: 45, equipment: 'Machine / DB', notes: 'Full 2-second stretch at bottom.' },
    ],
  },
  {
    id: 'ul_upper_b',
    dayTitle: 'Upper Body B',
    focus: 'Hypertrophy & Balance',
    estimatedMin: 55,
    exercises: [
      { id: 'incline_db', name: 'Incline DB Press', muscleGroup: 'Chest', sets: 4, reps: '8-12', restSec: 90, equipment: 'Dumbbells', notes: '30-degree bench angle targets upper chest comfortably.' },
      { id: 'pullups', name: 'Pull-ups / Assisted Pull-ups', muscleGroup: 'Back', sets: 3, reps: '6-10', restSec: 90, equipment: 'Bar / Machine', notes: 'Full dead hang to chin over bar.' },
      { id: 'cable_fly', name: 'Cable Chest Fly', muscleGroup: 'Chest', sets: 3, reps: '12-15', restSec: 60, equipment: 'Cable', notes: 'Slight elbow bend, hug motion.' },
      { id: 'face_pull', name: 'Cable Face Pulls', muscleGroup: 'Shoulders', sets: 3, reps: '15', restSec: 60, equipment: 'Cable', notes: 'Great for posture and rotator cuff health.' },
      { id: 'lat_raise_b', name: 'Lateral Raises', muscleGroup: 'Shoulders', sets: 3, reps: '12-15', restSec: 60, equipment: 'Dumbbells', notes: 'Control the lowering phase.' },
      { id: 'hanging_knee', name: 'Hanging Knee Raise', muscleGroup: 'Core', sets: 3, reps: '12-15', restSec: 60, equipment: 'Pull-up Bar', notes: 'Curl pelvis upward smoothly.' },
    ],
  },
  {
    id: 'ul_lower_b',
    dayTitle: 'Lower Body B',
    focus: 'Posterior Chain & Core',
    estimatedMin: 50,
    exercises: [
      { id: 'hip_thrust', name: 'Barbell / DB Hip Thrust', muscleGroup: 'Glutes', sets: 4, reps: '8-12', restSec: 90, equipment: 'Barbell / DB', notes: 'Pause 1 second at top, chin tucked.' },
      { id: 'leg_press_b', name: 'Leg Press', muscleGroup: 'Quads', sets: 3, reps: '10-12', restSec: 90, equipment: 'Machine', notes: 'Do not lock knees out forcefully.' },
      { id: 'bulgarian_split', name: 'Bulgarian Split Squat', muscleGroup: 'Legs', sets: 3, reps: '8-10 each', restSec: 75, equipment: 'Dumbbells', notes: 'Controlled balance, front heel planted.' },
      { id: 'leg_ext', name: 'Leg Extension', muscleGroup: 'Quads', sets: 3, reps: '12-15', restSec: 60, equipment: 'Machine', notes: 'Slow squeeze at top.' },
      { id: 'plank_b', name: 'Weighted / Side Plank', muscleGroup: 'Core', sets: 3, reps: '45s', restSec: 45, equipment: 'Bodyweight', notes: 'Steady nasal breathing.' },
    ],
  },
];

const PPL_ADVANCED: WorkoutDayPlan[] = [
  {
    id: 'ppl_push',
    dayTitle: 'Push Day',
    focus: 'Chest, Shoulders, Triceps',
    estimatedMin: 60,
    exercises: [
      { id: 'p_bench', name: 'Barbell Bench Press', muscleGroup: 'Chest', sets: 4, reps: '6-8', restSec: 120, equipment: 'Barbell', notes: 'Controlled eccentric, strong leg drive.' },
      { id: 'p_incline', name: 'Incline DB Press', muscleGroup: 'Chest', sets: 3, reps: '8-12', restSec: 90, equipment: 'Dumbbells', notes: 'Full range with shoulder control.' },
      { id: 'p_ohp', name: 'Overhead Press', muscleGroup: 'Shoulders', sets: 3, reps: '8-10', restSec: 90, equipment: 'Barbell / DB', notes: 'Brace core and glutes.' },
      { id: 'p_lat_raise', name: 'Cable Lateral Raise', muscleGroup: 'Shoulders', sets: 4, reps: '12-15', restSec: 60, equipment: 'Cable', notes: 'Constant tension through range.' },
      { id: 'p_oh_tri', name: 'Overhead Tricep Extension', muscleGroup: 'Triceps', sets: 3, reps: '10-12', restSec: 60, equipment: 'Cable / DB', notes: 'Full stretch behind head.' },
      { id: 'p_dip', name: 'Weighted Dips / Pushdown', muscleGroup: 'Triceps', sets: 3, reps: '10-15', restSec: 60, equipment: 'Bodyweight', notes: 'Keep shoulders away from ears.' },
    ],
  },
  {
    id: 'ppl_pull',
    dayTitle: 'Pull Day',
    focus: 'Back, Rear Delts, Biceps',
    estimatedMin: 60,
    exercises: [
      { id: 'pl_pullup', name: 'Weighted / Strict Pull-ups', muscleGroup: 'Back', sets: 4, reps: '6-10', restSec: 120, equipment: 'Bar', notes: 'Full dead hang each rep.' },
      { id: 'pl_row', name: 'Chest-Supported Row', muscleGroup: 'Back', sets: 4, reps: '8-12', restSec: 90, equipment: 'Machine / DB', notes: 'Drive elbows back without jerking.' },
      { id: 'pl_lat', name: 'Single-Arm Cable Pulldown', muscleGroup: 'Lats', sets: 3, reps: '10-12 each', restSec: 60, equipment: 'Cable', notes: 'Drive elbow into hip.' },
      { id: 'pl_face', name: 'Face Pulls', muscleGroup: 'Rear Delts', sets: 3, reps: '15-20', restSec: 60, equipment: 'Cable', notes: 'External rotation at end range.' },
      { id: 'pl_curl', name: 'Incline DB Curl', muscleGroup: 'Biceps', sets: 3, reps: '10-12', restSec: 60, equipment: 'Dumbbells', notes: 'Long head stretch with steady elbows.' },
      { id: 'pl_hammer', name: 'Rope Hammer Curl', muscleGroup: 'Biceps', sets: 3, reps: '12-15', restSec: 60, equipment: 'Cable', notes: 'Squeeze forearm & brachialis.' },
    ],
  },
  {
    id: 'ppl_legs',
    dayTitle: 'Legs & Core',
    focus: 'Quads, Hamstrings, Glutes',
    estimatedMin: 65,
    exercises: [
      { id: 'lg_squat', name: 'Barbell Squat', muscleGroup: 'Quads', sets: 4, reps: '6-8', restSec: 150, equipment: 'Barbell', notes: 'Solid bracing and steady depth.' },
      { id: 'lg_rdl', name: 'Romanian Deadlift', muscleGroup: 'Hamstrings', sets: 4, reps: '8-10', restSec: 120, equipment: 'Barbell', notes: 'Slow 3-second negative.' },
      { id: 'lg_bss', name: 'Bulgarian Split Squat', muscleGroup: 'Legs', sets: 3, reps: '10 each', restSec: 75, equipment: 'Dumbbells', notes: 'Slight forward lean for glutes.' },
      { id: 'lg_curl', name: 'Leg Curl', muscleGroup: 'Hamstrings', sets: 3, reps: '12-15', restSec: 60, equipment: 'Machine', notes: 'No hip lift off pad.' },
      { id: 'lg_calf', name: 'Calf Raise', muscleGroup: 'Calves', sets: 4, reps: '12-15', restSec: 45, equipment: 'Machine', notes: 'Pause at bottom and top.' },
      { id: 'lg_ab', name: 'Cable Crunch', muscleGroup: 'Core', sets: 3, reps: '12-15', restSec: 60, equipment: 'Cable', notes: 'Flex spine smoothly, not hips.' },
    ],
  },
];

export function getWorkoutPlanForLevel(level: ExperienceLevel): {
  planName: string;
  frequencyLabel: string;
  description: string;
  days: WorkoutDayPlan[];
} {
  if (level === 'beginner') {
    return {
      planName: 'Beginner Full Body',
      frequencyLabel: '3–4 days / week',
      description: 'Low-complexity compound movements focused on safe form, gradual progression, and solid recovery.',
      days: FULL_BODY_BEGINNER,
    };
  }
  if (level === 'intermediate') {
    return {
      planName: 'Upper / Lower Split',
      frequencyLabel: '4 days / week',
      description: 'Balanced strength and hypertrophy split giving every muscle group two focused touches per week.',
      days: UPPER_LOWER_INTERMEDIATE,
    };
  }
  return {
    planName: 'Push / Pull / Legs',
    frequencyLabel: '5–6 days / week',
    description: 'Higher-volume split tailored for experienced lifters managing sleep, nutrition, and deload weeks.',
    days: PPL_ADVANCED,
  };
}
