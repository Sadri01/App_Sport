// Connexion à la base partagée. Ces deux valeurs sont publiques par nature (elles sont dans toute
// application Supabase) : ce sont les règles de supabase/schema.sql qui protègent les données.
// Ne JAMAIS mettre ici une clé « secret » ou « service_role ».
// Tant que les deux sont vides, l'application tourne en mode démonstration.
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? '';
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? '';
