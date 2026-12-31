// Rebuild with NEXT_PUBLIC_SHOW_PHOTOGRAPHY=true once the catalog is available.
export const showPhotography = process.env.NEXT_PUBLIC_SHOW_PHOTOGRAPHY === 'true';

export const navItems = [
  { name: 'About', section: 1 },
  { name: 'Experience', section: 2 },
  { name: 'Education', section: 3 },
  { name: 'Skills', section: 4 },
  ...(showPhotography ? [{ name: 'Photography', section: 5 }] : []),
  { name: 'Contact', section: 6 },
];
