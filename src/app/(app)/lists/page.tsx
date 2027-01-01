import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getListsWithCounts } from "@/lib/lists/queries";
import { ListsView } from "@/components/lists/lists-view";

export const metadata: Metadata = {
  title: "My Lists",
};

export default async function ListsPage() {
  await requireUser();
  const lists = await getListsWithCounts();

  return <ListsView lists={lists} />;
}
