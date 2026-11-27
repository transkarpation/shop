/**
 * Demo accounts: created by the seed script; /login shows quick sign-in buttons for them.
 * They all share one public password, so quick login is disabled in production
 * (see isDemoLoginEnabled).
 */
export const DEMO_PASSWORD = "password123";

export const DEMO_ACCOUNTS = [
  { key: "alice", email: "alice@example.com", name: "Alice Koval", role: "seller", note: "Coffee Lab, Tea House" },
  { key: "bob", email: "bob@example.com", name: "Bohdan Melnyk", role: "seller", note: "Wood Craft" },
  { key: "olena", email: "olena@example.com", name: "Olena Shevchuk", role: "seller", note: "Clay Studio" },
  { key: "taras", email: "taras@example.com", name: "Taras Bondar", role: "seller", note: "Bike Dock" },
  { key: "buyer", email: "buyer@example.com", name: "Iryna Petrenko", role: "buyer", note: "orders + cart" },
  { key: "maria", email: "maria@example.com", name: "Maria Tkachenko", role: "buyer", note: "orders" },
  { key: "ivan", email: "ivan@example.com", name: "Ivan Savchuk", role: "buyer", note: "orders" },
] as const;

export type DemoAccountKey = (typeof DEMO_ACCOUNTS)[number]["key"];
