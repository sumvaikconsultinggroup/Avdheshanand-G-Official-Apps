export const sceneImages = {
  temple: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=80',
  river: 'https://images.unsplash.com/photo-1511754863001-18d44abd0a93?auto=format&fit=crop&w=1200&q=80',
  lamps: 'https://images.unsplash.com/photo-1574266742257-41460b7992ee?auto=format&fit=crop&w=1200&q=80',
  books: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1200&q=80',
  hills: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
  gathering: 'https://images.unsplash.com/photo-1665413793087-d58c23e3a177?auto=format&fit=crop&w=1200&q=80',
  teachings: 'https://images.unsplash.com/photo-1667162862361-e2dbce58db05?auto=format&fit=crop&w=1200&q=80',
  diksha: 'https://images.unsplash.com/photo-1572203176799-40836603681d?auto=format&fit=crop&w=1200&q=80',
  devotees: 'https://images.unsplash.com/photo-1783255166608-cc066c17cb5f?auto=format&fit=crop&w=1200&q=80',
  prayer: 'https://images.unsplash.com/photo-1498805983167-a523078d762c?auto=format&fit=crop&w=1200&q=80',
} as const;

export type SceneKey = keyof typeof sceneImages;

export function sceneFor(key: SceneKey) {
  return sceneImages[key];
}
