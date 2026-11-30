export type Contact = {
    name: string
    email: string
    online: boolean
}

// Données simulées : à remplacer par la présence réelle (API / WebSocket)
export const contacts: Contact[] = [
    { name: 'Administration', email: 'admin@ecole.mg', online: true },
    { name: 'Jean Rakoto', email: 'jean@ecole.mg', online: false },
    { name: 'Service informatique', email: 'informatique@ecole.mg', online: true },
    { name: 'Marie', email: 'marie@ecole.mg', online: false },
]

export const findContact = (email: string) =>
    contacts.find(c => c.email.toLowerCase() === email.trim().toLowerCase())
