import { Suspense } from "react";
import { PickerHeading } from "@/features/board/PickerHeading";
import { Picker } from "@/features/board/Picker";
import { ToolShell } from "@/features/home/ToolShell";
import { getSiteClock } from "@/lib/site-clock";

export default async function BoardPage() {
  const { boardYear } = await getSiteClock();
  return (
    <ToolShell current="board">
      <Suspense
        fallback={
          <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:grid-rows-[1fr_auto_1fr] lg:gap-x-16">
            <PickerHeading year={boardYear} />
            <div className="-mx-[18px] mt-[18px] h-[390px] bg-card sm:-mx-8 sm:h-[460px] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mx-0 lg:self-center lg:mt-0 lg:h-[min(700px,calc(100dvh_-_150px))] lg:rounded-[32px]" />
          </div>
        }
      >
        <Picker currentYear={boardYear} />
      </Suspense>
    </ToolShell>
  );
}
