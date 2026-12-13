import { useMemo, useState } from 'react';
import { Clapperboard, Users } from 'lucide-react';
import { R, Student } from '../lib/api';
import { useData } from '../lib/app';
import { presentationFor, describePresentation } from '@shared/needs.js';
import { STORY_META } from '@shared/story.js';
import { Card, PageHeader, PageSkeleton, Badge } from '../components/ui';
import { StoryPlayer, modesFromPresentation } from '../components/StoryPlayer';
import { StudentPicker } from '../components/StudentPicker';
import { AITeacher } from '../components/AITeacher';

export default function Cartoons() {
  const st = useData(() => R.list<Student>('students'));
  const [sid, setSid] = useState<number | null>(null);
  const s = st.data?.find((x) => x.id === sid);
  const p = useMemo(() => (s ? presentationFor(s.supports, s.needs) : null), [s]);
  if (st.loading) return <PageSkeleton />;
  return (
    <div>
      <PageHeader icon={<Clapperboard />} title="Мультфильмдер" subtitle="Анимациялық әңгімелер оқушы қажеттілігіне сай көрсетіледі" />
      <Card className="p-4 mb-5">
        <div className="text-sm font-semibold text-ink-2 mb-2 flex items-center gap-2"><Users size={16} /> Кім үшін көрсетеміз?</div>
        <StudentPicker students={st.data || []} value={sid} onChange={setSid} allowNone noneLabel="Жалпы көрсету" />
        {p && <div className="flex flex-wrap gap-1 mt-3">{describePresentation(p).map((d: string) => <Badge key={d}>{d}</Badge>)}</div>}
      </Card>
      <div className="grid xl:grid-cols-[1fr_340px] gap-6 items-start">
        <Card className="p-4 md:p-5">
          <div className="flex items-center justify-between mb-3"><div><h2 className="font-bold text-ink text-lg">«{STORY_META.title}»</h2><p className="text-sm text-ink-3">{STORY_META.author} · {STORY_META.grade}</p></div></div>
          <StoryPlayer key={sid ?? 'all'} initialModes={p ? modesFromPresentation(p) : ['normal', 'subtitles']} silent={p?.silent} />
        </Card>
        <div className="space-y-4">
          <Card className="p-4"><AITeacher line="Ал енді әңгімені анимация арқылы көрейік. Кейіпкерлер не істегеніне назар сал." compact /></Card>
          <Card className="p-4">
            <h3 className="font-bold text-ink mb-2">Көрерменге сұрақтар</h3>
            <ol className="text-sm text-ink-2 space-y-1.5 list-decimal pl-4"><li>Бала неге тағаны алмады?</li><li>Әкесі тағаны не істеді?</li><li>Бала шие үшін неше рет еңкейді?</li><li>Әкенің сабағы неде?</li></ol>
          </Card>
          <Card className="p-4 bg-gradient-to-br from-brand-50 to-white">
            <h3 className="font-bold text-ink mb-1">Тағы мультфильм</h3>
            <p className="text-sm text-ink-3">Жаңа әңгімелер үшін «Сабақтар» бөлімінде өз мәтініңізді енгізіп, AI бейімдеуін қолданыңыз. Анимация әзірге «Әке мен бала» әңгімесіне жасалған.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
