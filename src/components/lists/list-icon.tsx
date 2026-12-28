import {
  BookOpen,
  Briefcase,
  Folder,
  Heart,
  Home,
  ShoppingBag,
  Sparkles,
  Star,
  Target,
  type LucideIcon,
} from "lucide-react";

export const LIST_ICON_OPTIONS: readonly {
  value: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { value: "folder", label: "Folder", icon: Folder },
  { value: "briefcase", label: "Work", icon: Briefcase },
  { value: "home", label: "Home", icon: Home },
  { value: "book-open", label: "Study", icon: BookOpen },
  { value: "target", label: "Goals", icon: Target },
  { value: "shopping-bag", label: "Shopping", icon: ShoppingBag },
  { value: "heart", label: "Personal", icon: Heart },
  { value: "star", label: "Favorites", icon: Star },
  { value: "sparkles", label: "Ideas", icon: Sparkles },
];

export function ListIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string | null;
  className?: string;
}) {
  switch (name) {
    case "briefcase":
      return <Briefcase className={className} aria-hidden="true" />;
    case "home":
      return <Home className={className} aria-hidden="true" />;
    case "book-open":
      return <BookOpen className={className} aria-hidden="true" />;
    case "target":
      return <Target className={className} aria-hidden="true" />;
    case "shopping-bag":
      return <ShoppingBag className={className} aria-hidden="true" />;
    case "heart":
      return <Heart className={className} aria-hidden="true" />;
    case "star":
      return <Star className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    default:
      return <Folder className={className} aria-hidden="true" />;
  }
}