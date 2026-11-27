import { requireSession } from "~/server/auth/require";
import { NewStoreForm } from "./new-store-form";

export default async function NewStorePage() {
  await requireSession("/dashboard/new");
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-2xl font-bold">Новий магазин</h1>
      <NewStoreForm />
    </div>
  );
}
