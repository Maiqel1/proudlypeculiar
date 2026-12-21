import { redirect } from "next/navigation";

export default function WritePage() {
  redirect("/jar?write=1");
}
