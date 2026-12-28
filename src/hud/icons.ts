import {
  Apple,
  Axe,
  Bug,
  CalendarDays,
  Camera,
  Check,
  Clock,
  CloudFog,
  CloudRain,
  createElement,
  Crosshair,
  Eye,
  FastForward,
  Flame,
  Flower2,
  Footprints,
  Gauge,
  Hammer,
  Heart,
  House,
  Leaf,
  Map,
  Minus,
  Moon,
  Mountain,
  Package,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Skull,
  Snowflake,
  Sun,
  Thermometer,
  TreePine,
  Users,
  Utensils,
  Wheat,
  Wind,
  X,
  type IconNode,
} from 'lucide';

const ICONS: Record<string, IconNode> = {
  apple: Apple,
  axe: Axe,
  bug: Bug,
  'calendar-days': CalendarDays,
  camera: Camera,
  check: Check,
  clock: Clock,
  'cloud-fog': CloudFog,
  'cloud-rain': CloudRain,
  crosshair: Crosshair,
  eye: Eye,
  'fast-forward': FastForward,
  flame: Flame,
  'flower-2': Flower2,
  footprints: Footprints,
  gauge: Gauge,
  hammer: Hammer,
  heart: Heart,
  house: House,
  leaf: Leaf,
  map: Map,
  minus: Minus,
  moon: Moon,
  mountain: Mountain,
  package: Package,
  pause: Pause,
  play: Play,
  plus: Plus,
  'rotate-ccw': RotateCcw,
  settings: Settings,
  skull: Skull,
  snowflake: Snowflake,
  sun: Sun,
  thermometer: Thermometer,
  'tree-pine': TreePine,
  users: Users,
  utensils: Utensils,
  wheat: Wheat,
  wind: Wind,
  x: X,
};

export function iconMarkup(name: string, className = 'size-4 shrink-0'): string {
  return `<i data-lucide="${name}" class="${className}" aria-hidden="true"></i>`;
}

export function paintIcons(root: ParentNode = document): void {
  root.querySelectorAll('i[data-lucide]').forEach((node) => {
    const name = node.getAttribute('data-lucide');
    const icon = name ? ICONS[name] : undefined;
    if (!name || !icon) return;
    const svg = createElement(icon, {
      class: ['lucide', `lucide-${name}`, node.getAttribute('class') ?? ''].filter(Boolean).join(' '),
      'aria-hidden': 'true',
    });
    node.replaceWith(svg);
  });
}
