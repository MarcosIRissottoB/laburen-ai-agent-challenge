export type User = {
  id: string;
  email: string;
  name: string;
};

const users: User[] = [
  { id: "u1", email: "user1@example.com", name: "Usuario Uno" },
  { id: "u2", email: "user2@example.com", name: "Usuario Dos" },
  { id: "u3", email: "user3@example.com", name: "Usuario Tres" },
];

/**
 * Lists mock users (no DB, no auth).
 */
export function listUsers(): User[] {
  return users;
}
