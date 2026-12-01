// Stable colour for every category, derived from its id, so a new category
// gets its own tone automatically and existing ones never change colour when
// categories are added or reordered. Full class strings so Tailwind keeps them.

export interface CategoryTone {
  chip: string; // resting state
  active: string; // selected state
  dot: string;
}

export const CATEGORY_TONES: CategoryTone[] = [
  { // champagne
    chip: "border-[#C9A574] bg-[#F6EBD7] text-[#5F4523] hover:bg-[#F0DFC1]",
    active: "border-[#8A6B40] bg-[#8A6B40] text-white",
    dot: "bg-[#C9A574]",
  },
  { // rose
    chip: "border-[#D9988F] bg-[#FBE9E7] text-[#702F29] hover:bg-[#F6D8D4]",
    active: "border-[#A8554C] bg-[#A8554C] text-white",
    dot: "bg-[#D9988F]",
  },
  { // sage
    chip: "border-[#9DB896] bg-[#E8F0E6] text-[#32502D] hover:bg-[#D9E6D5]",
    active: "border-[#567A4F] bg-[#567A4F] text-white",
    dot: "bg-[#9DB896]",
  },
  { // slate blue
    chip: "border-[#8FAAC8] bg-[#E6EEF6] text-[#274260] hover:bg-[#D5E2EF]",
    active: "border-[#476B96] bg-[#476B96] text-white",
    dot: "bg-[#8FAAC8]",
  },
  { // plum
    chip: "border-[#B792C0] bg-[#F1E7F3] text-[#52295F] hover:bg-[#E6D4EA]",
    active: "border-[#7D4D8D] bg-[#7D4D8D] text-white",
    dot: "bg-[#B792C0]",
  },
  { // terracotta
    chip: "border-[#D9A27C] bg-[#F9E8DC] text-[#6E3A1B] hover:bg-[#F3D6C2]",
    active: "border-[#A5612F] bg-[#A5612F] text-white",
    dot: "bg-[#D9A27C]",
  },
  { // teal
    chip: "border-[#86BDB9] bg-[#E2F1F0] text-[#194C49] hover:bg-[#CFE7E5]",
    active: "border-[#347D79] bg-[#347D79] text-white",
    dot: "bg-[#86BDB9]",
  },
];

function hash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** One fixed tone per category id. Pure hash, so adding, removing or
 *  reordering categories never changes another category's colour. */
export function toneFor(id: string): CategoryTone {
  return CATEGORY_TONES[hash(id) % CATEGORY_TONES.length] ?? CATEGORY_TONES[0];
}
