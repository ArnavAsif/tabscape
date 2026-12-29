import React from 'react';
import {
  Compass,
  Briefcase,
  Terminal,
  BookOpen,
  Leaf,
  Film,
  Rocket,
  Palette,
  Layers,
  Sparkles,
} from 'lucide-react';

export const SPACE_ICON_OPTIONS: Array<{
  id: string;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'compass', label: 'Personal', Icon: Compass },
  { id: 'briefcase', label: 'Work', Icon: Briefcase },
  { id: 'terminal', label: 'Developer', Icon: Terminal },
  { id: 'book-open', label: 'Study', Icon: BookOpen },
  { id: 'leaf', label: 'Focus', Icon: Leaf },
  { id: 'film', label: 'Media', Icon: Film },
  { id: 'rocket', label: 'Launch', Icon: Rocket },
  { id: 'palette', label: 'Studio', Icon: Palette },
  { id: 'sparkles', label: 'Creative', Icon: Sparkles },
  { id: 'layers', label: 'Workspace', Icon: Layers },
];

export const SpaceIcon: React.FC<{ iconId?: string; className?: string }> = ({
  iconId,
  className = 'w-3.5 h-3.5',
}) => {
  const found = SPACE_ICON_OPTIONS.find((o) => o.id === iconId) ?? SPACE_ICON_OPTIONS[0]!;
  const Icon = found.Icon;
  return <Icon className={className} />;
};
