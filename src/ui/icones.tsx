// Ícones em SVG. As etapas têm desenho próprio (o líder escolhe); as partes de cada etapa usam o Lucide.
import {
  Anchor,
  BatteryCharging,
  BookMarked,
  BookOpen,
  CalendarDays,
  Compass,
  Crown,
  Cross,
  Droplets,
  Feather,
  Flame,
  Footprints,
  Gem,
  Gift,
  GraduationCap,
  HandHeart,
  HandHelping,
  Heart,
  HeartHandshake,
  House,
  KeyRound,
  Layers,
  Megaphone,
  MessageCircleHeart,
  Network,
  Puzzle,
  Sailboat,
  ScrollText,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  Sunrise,
  Target,
  Trophy,
  Users,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

export const ICONES_PONTO: Record<string, LucideIcon> = {
  cross: Cross,
  gift: Gift,
  sailboat: Sailboat,
  sunrise: Sunrise,
  search: Search,
  anchor: Anchor,
  "message-circle-heart": MessageCircleHeart,
  heart: Heart,
  "battery-charging": BatteryCharging,
  smartphone: Smartphone,
  flame: Flame,
  droplets: Droplets,
  house: House,
  users: Users,
  puzzle: Puzzle,
  "hand-helping": HandHelping,
  gem: Gem,
  megaphone: Megaphone,
  network: Network,
  footprints: Footprints,
  "graduation-cap": GraduationCap,
  sprout: Sprout,
  "heart-handshake": HeartHandshake,
  send: Send,
  utensils: Utensils,
  "book-open": BookOpen,
  compass: Compass,
  star: Star,
  sparkles: Sparkles,
  "shield-check": ShieldCheck,
  target: Target,
  feather: Feather,
  crown: Crown,
  trophy: Trophy,
  "key-round": KeyRound,
  zap: Zap,
  layers: Layers,
  "scroll-text": ScrollText,
  "book-marked": BookMarked,
  "calendar-days": CalendarDays,
  "hand-heart": HandHeart,
};

export const NOMES_ICONES_ETAPA = ["bussola", "livro", "vaso", "bacia", "tocha", "arvore"] as const;

export function IconePonto({ nome, tamanho = 22 }: { nome: string; tamanho?: number }) {
  if ((NOMES_ICONES_ETAPA as readonly string[]).includes(nome)) return <IconeEtapa nome={nome} tamanho={tamanho} />;
  const I = ICONES_PONTO[nome] ?? Star;
  return <I size={tamanho} strokeWidth={2.2} aria-hidden="true" />;
}

const comum = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function IconeEtapa({ nome, tamanho = 40 }: { nome: string; tamanho?: number }) {
  let corpo: ReactNode;
  switch (nome) {
    case "bussola":
      corpo = (
        <>
          <circle cx="24" cy="24" r="17.5" {...comum} opacity=".55" />
          <path d="M24 6.5 27.6 20.4 41.5 24 27.6 27.6 24 41.5 20.4 27.6 6.5 24 20.4 20.4Z" fill="currentColor" />
          <circle cx="24" cy="24" r="3.2" fill="var(--fundo-icone, #000)" />
        </>
      );
      break;
    case "livro":
      corpo = (
        <>
          <path d="M24 14C19 10.4 12 10 6 11.6V36.2C12 34.6 19 35 24 38.6 29 35 36 34.6 42 36.2V11.6C36 10 29 10.4 24 14Z" {...comum} />
          <path d="M24 14V38.6" {...comum} />
          <path
            d="M11 18.2C14 17.6 17 17.8 19.6 18.8M11 23.6C14 23 17 23.2 19.6 24.2M28.4 18.8C31 17.8 34 17.6 37 18.2M28.4 24.2C31 23.2 34 23 37 23.6"
            {...comum}
            strokeWidth={2}
            opacity=".7"
          />
        </>
      );
      break;
    case "vaso":
      corpo = (
        <>
          <path
            d="M18.5 8H29.5M20 8C20 12 17.5 13 17.5 15.6 17.5 17.2 19.2 17.6 19.2 19.2 13.2 21.6 10.2 26.6 11.6 32 13.1 37.8 18 41 24 41 30 41 34.9 37.8 36.4 32 37.8 26.6 34.8 21.6 28.8 19.2 28.8 17.6 30.5 17.2 30.5 15.6 30.5 13 28 12 28 8"
            {...comum}
          />
          <path d="M13.6 28.4C20 30.4 28 30.4 34.4 28.4" {...comum} strokeWidth={2} opacity=".65" />
          <path d="M9 45H39" {...comum} opacity=".45" />
        </>
      );
      break;
    case "bacia":
      corpo = (
        <>
          <path d="M5.5 24.5H42.5C41.6 33.4 33.8 39 24 39 14.2 39 6.4 33.4 5.5 24.5Z" {...comum} />
          <path d="M16 39.4 14 43.5H34L32 39.4" {...comum} />
          <path d="M11.5 29C17 31 31 31 36.5 29" {...comum} strokeWidth={2} opacity=".6" />
          <path d="M9.5 24.5V12.5C9.5 9.6 11.6 7.5 14.5 7.5H17C19.9 7.5 22 9.6 22 12.5V21" {...comum} />
          <path d="M15.5 7.5V24.5" {...comum} strokeWidth={2} opacity=".55" />
        </>
      );
      break;
    case "tocha":
      corpo = (
        <>
          <path
            d="M24 4.5C28.7 9.6 31.4 13.4 31.4 18 31.4 22.2 28.2 25.2 24 25.2 19.8 25.2 16.6 22.2 16.6 18 16.6 15 18.2 12.8 20.4 10.8 20.7 13.9 21.9 15.4 23.4 16 22.4 12.2 22.9 8.4 24 4.5Z"
            fill="currentColor"
          />
          <path d="M15.5 26.5H32.5L30 31.5H18Z" {...comum} />
          <path d="M20.6 31.5 22.3 44.5H25.7L27.4 31.5" {...comum} />
        </>
      );
      break;
    case "arvore":
      corpo = (
        <>
          <path d="M24 44.5V27.5" {...comum} strokeWidth={3} />
          <path d="M24 33 18.5 27.6M24 30 29.5 25" {...comum} />
          <path
            d="M24 4.5C31 4.5 36 9 36 14.6 40 16.2 41.6 19.8 40.1 23.4 38.6 27 35 28 31.6 27H16.4C13 28 9.4 27 7.9 23.4 6.4 19.8 8 16.2 12 14.6 12 9 17 4.5 24 4.5Z"
            fill="currentColor"
            opacity=".92"
          />
          <circle cx="11.5" cy="36" r="2.1" fill="currentColor" />
          <circle cx="36.5" cy="37.5" r="2.1" fill="currentColor" />
          <circle cx="31.5" cy="43.2" r="1.7" fill="currentColor" />
          <circle cx="16" cy="43" r="1.7" fill="currentColor" />
        </>
      );
      break;
    default:
      return <IconePonto nome={nome} tamanho={tamanho} />;
  }
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 48 48" aria-hidden="true">
      {corpo}
    </svg>
  );
}
