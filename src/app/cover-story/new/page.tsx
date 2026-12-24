import { redirect } from "next/navigation";
import { DIY_LINK } from "@/lib/payments";

export default function NewIssuePage() {
  redirect(DIY_LINK);
}
