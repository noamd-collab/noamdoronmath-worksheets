-- Apply to an existing prepared-hint bank after release approval.
-- The source bindings distinguish these legacy worksheets from other editions.
begin;
do $editorial$
declare
  target record;
  current_hint text;
begin
  for target in
    select * from (values
      ('G8-T19-E-Q05ד',
       'b57712d1f0cc47d1ad85c57d2ecdb384',
       'bb947b8219bb9ee9ed368ca547150a4b819748be13c73d6d4b24d5db360d9b53',
       'הגרף מורכב מקטע עולה המקביל לציר y וקטע אופקי המקביל לציר x, כאשר נקודת החיבור ביניהם היא נקודת המעבר.',
       'עברו משמאל לימין לאורך הקטע הנטוי ואחר כך לאורך הקטע האופקי. קראו בכל נקודת קצה את הזמן בדקות ואת כמות המים בליטרים. כמה ערכים של כמות המים מתאימים לזמן שבו הקטעים נפגשים?'),
      ('G8-T32-A-Q18א',
       'ab9f9a9beeae48a080936b7a305c2928',
       'abe6879747df5f9e9a8c10ca05ff568e8559b37d8fc6ecfd1c63f12127077340',
       'הגיל הממוצע של שאר הנגנים חייב להיות גבוה מ־18 כדי לפצות על כך שהכנרים צעירים יותר ומשקלם קטן יותר.',
       'דמיינו שממוצע שאר הנגנים הוא $18$. שתי הקבוצות רחוקות אז באותה מידה מ־$15$. לאיזה צד של $15$ הייתה הקבוצה הגדולה מושכת את הממוצע? איך צריך לשנות את הממוצע שלה כדי שממוצע התזמורת יהיה $15$?'),
      ('G8-T62-E-Q05ב',
       '50a26e70686441ddb056a5a3a17d99ce',
       '057c61e991affa4e2b1ba1c3d252106398a608f522e5daa6632a5ab8b11b758e',
       'בדקו האם סכום הזוויות החד־צדדיות $∠ABC$ ו־$∠BCD$ הוא $180$ מעלות כדי לקבוע אם $AD$ מקביל ל־$BC$.',
       'עקבו אחר החותך $DC$ בין $AD$ ל־$BC$. הוסיפו לזווית שמצאתם ב־$C$ את הזווית הפנימית ב־$D$, והשוו את הסכום ל־$180°$.')
    ) as fixes(exercise_id, pdf_hash, native_hash, old_hint, new_hint)
  loop
    select hint_3 into current_hint
    from public.noam_ramzi_hints
    where exercise_id = target.exercise_id
      and status = 'verified'
      and source_pdf_hash = target.pdf_hash
      and source_native_sha256 = target.native_hash
    for update;
    if not found or current_hint not in (target.old_hint, target.new_hint) then
      raise exception 'Unexpected hint or source binding for %', target.exercise_id;
    end if;
    if current_hint = target.old_hint then
      update public.noam_ramzi_hints set hint_3 = target.new_hint
      where exercise_id = target.exercise_id;
    end if;
  end loop;
end;
$editorial$;
commit;
