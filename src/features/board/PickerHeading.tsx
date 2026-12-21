export function PickerHeading({ year }: { year: number }) {
  return (
    <div className="pt-2 lg:col-start-1 lg:row-start-1 lg:self-end">
      <p className="eyebrow text-muted">STEP 1 OF 3</p>
      <h1 className="display mt-2.5 text-[40px] sm:text-[52px] lg:text-[76px] xl:text-[88px]">
        Pick your
        <br />
        {year} layout
      </h1>
    </div>
  );
}
