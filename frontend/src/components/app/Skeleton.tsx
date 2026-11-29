/** Loading skeletons for the route-level loading.tsx files. Built from the same Page / Card /
 * Grid boxes as the real pages, so widths and spacing match and nothing jumps when the content
 * arrives. Every shape is aria-hidden; screen readers hear the one "Memuat…" status line. */

import type { CSSProperties, ReactNode } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Card, Grid, Page } from "./ui";
import u from "./ui.module.css";
import s from "./Skeleton.module.css";

type Len = number | string;

/** One placeholder shape. `round` = pill (true) or a corner radius in px. */
export function Bone({ w = "100%", h = 14, round, grow }: { w?: Len; h?: Len; round?: true | number; grow?: boolean }) {
  const style: CSSProperties = { width: w, height: h };
  if (round !== undefined) style.borderRadius = round === true ? 999 : round;
  if (grow) style.flex = "1 1 0";
  return <span aria-hidden="true" className={s.bone} style={style} />;
}

const LINE_WIDTHS = ["100%", "92%", "84%", "96%", "88%"];

/** A paragraph: full-ish lines with a shorter last one. */
export function Lines({ n = 3 }: { n?: number }) {
  return (
    <div className={s.lines}>
      {Array.from({ length: n }, (_, i) => (
        <Bone key={i} w={i === n - 1 && n > 1 ? "62%" : LINE_WIDTHS[i % LINE_WIDTHS.length]} />
      ))}
    </div>
  );
}

function Status({ label }: { label: string }) {
  return (
    <span role="status" className="visually-hidden">
      {label}
    </span>
  );
}

/** The page frame: same <main> as Page, content fades in after a beat so fast loads don't flash. */
export function LoadingPage({ width, children }: { width?: "narrow" | "mid" | "wide"; children: ReactNode }) {
  return (
    <Page width={width}>
      <div className={s.root}>
        <Status label="Memuat halaman…" />
        {children}
      </div>
    </Page>
  );
}

/** PageHead: optional eyebrow, title, subtitle and a button on the right. */
export function HeadBone({ eyebrow, sub = true, action }: { eyebrow?: boolean; sub?: boolean; action?: Len }) {
  return (
    <div className={u.head}>
      <div className={s.headText}>
        {eyebrow ? <Bone w={96} h={14} /> : null}
        <Bone w="min(440px, 82%)" h={34} round={10} />
        {sub ? <Bone w="min(580px, 96%)" h={16} /> : null}
      </div>
      {action ? <Bone w={action} h={44} round /> : null}
    </div>
  );
}

/** The small "← Kembali" link above a detail page. */
export function BackBone() {
  return <Bone w={150} h={14} />;
}

/** A segmented tab bar (project tabs, admin filters). */
export function TabsBone({ widths = [96, 176, 92] }: { widths?: number[] }) {
  return (
    <div className={s.tabs} aria-hidden="true">
      {widths.map((w, i) => (
        <Bone key={i} w={w} h={34} round={12} />
      ))}
    </div>
  );
}

/** A card with a title line and a few text lines (or your own bones). */
export function CardBone({
  title = true,
  lines = 3,
  pad,
  tone,
  children,
}: {
  title?: boolean;
  lines?: number;
  pad?: "md" | "lg";
  tone?: "flat";
  children?: ReactNode;
}) {
  return (
    <Card pad={pad} tone={tone}>
      {title ? <Bone w={170} h={18} round={6} /> : null}
      {children ?? <Lines n={lines} />}
    </Card>
  );
}

/** A full-width notice (Banner). */
export function BannerBone() {
  return <Bone h={76} round={18} />;
}

/** A clickable list row: title + status pill, meta line, row of pills (projects, invitations). */
export function RowBone({ pills = 3 }: { pills?: number }) {
  return (
    <Card>
      <div className={s.between}>
        <Bone w="min(340px, 62%)" h={20} round={6} />
        <Bone w={96} h={26} round />
      </div>
      <Bone w="min(460px, 88%)" />
      {pills ? (
        <div className={s.row}>
          {Array.from({ length: pills }, (_, i) => (
            <Bone key={i} w={[128, 104, 140][i % 3]} h={26} round />
          ))}
        </div>
      ) : null}
    </Card>
  );
}

/** A recommended volunteer: avatar, name and reasons, actions, score ring. */
export function CandidateBone() {
  return (
    <Card>
      <div className={s.cand}>
        <Bone w={52} h={52} round />
        <div className={s.candBody}>
          <Bone w="min(260px, 72%)" h={20} round={6} />
          <Bone w="min(340px, 92%)" />
          <Lines n={3} />
          <div className={s.row}>
            <Bone w={132} h={36} round />
            <Bone w={110} h={36} round />
          </div>
        </div>
        <span className={s.ring}>
          <Bone w={64} h={64} round />
        </span>
      </div>
    </Card>
  );
}

/** Progress steps (Timeline). */
export function TimelineBone({ n = 4 }: { n?: number }) {
  return (
    <div className={s.timeline}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={s.tlItem}>
          <Bone w={28} h={28} round />
          <div className={s.lines}>
            <Bone w={i % 2 ? "58%" : "70%"} h={15} />
            <Bone w={i % 2 ? "44%" : "52%"} h={12} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Form fields: label + input, then the submit button. */
export function FieldsBone({ n = 3, textarea = false }: { n?: number; textarea?: boolean }) {
  return (
    <div className={s.fields}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={s.field}>
          <Bone w={[150, 120, 180][i % 3]} h={14} />
          <Bone h={textarea && i === 0 ? 112 : 52} round={14} />
        </div>
      ))}
      <Bone w={190} h={48} round />
    </div>
  );
}

/** Step indicator (Steps). */
export function StepsBone({ n = 5 }: { n?: number }) {
  return (
    <div className={s.steps} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={s.step}>
          <Bone w={26} h={26} round />
          {i < n - 1 ? <Bone h={3} grow /> : null}
        </span>
      ))}
    </div>
  );
}

/** Two columns that stack on small screens (Grid cols="side"). */
export function SideBone({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <Grid cols="side">
      <div className={s.stack}>{left}</div>
      <div className={s.stack}>{right}</div>
    </Grid>
  );
}

/** Number tiles (admin queue stats). */
export function StatsBone({ n = 4 }: { n?: number }) {
  return (
    <div className={s.stats}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={s.stat}>
          <Bone w={90} h={13} />
          <Bone w={56} h={30} round={8} />
          <Bone w={100} h={12} />
        </div>
      ))}
    </div>
  );
}

/** A data table (admin queue). Rows turn into stacked blocks on phones, like the real table. */
export function TableBone({ rows = 5 }: { rows?: number }) {
  return (
    <div className={s.table}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.tr}>
          <div className={s.lines}>
            <Bone w="80%" h={15} />
            <Bone w="55%" h={12} />
          </div>
          <Bone w="70%" />
          <div className={s.lines}>
            <Bone w="75%" h={12} />
            <Bone w="65%" h={12} />
          </div>
          <Bone w="60%" />
          <Bone w={84} h={26} round />
          <Bone w={76} h={36} round />
        </div>
      ))}
    </div>
  );
}

/** A person card: avatar, name and one line, optional score ring (volunteer profile views). */
export function PersonBone({ ring = false }: { ring?: boolean }) {
  return (
    <Card pad="lg">
      <div className={s.person}>
        <Bone w={72} h={72} round />
        <div className={s.lines}>
          <Bone w="min(280px, 80%)" h={28} round={8} />
          <Bone w="min(380px, 95%)" />
        </div>
        {ring ? (
          <span className={s.ring}>
            <Bone w={72} h={72} round />
          </span>
        ) : null}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- shared page bodies

/** A narrow form page: optional steps, heading, one big card of fields. */
export function FormPageBones({ steps, banner, fields = 4, textarea }: { steps?: ReactNode; banner?: boolean; fields?: number; textarea?: boolean }) {
  return (
    <LoadingPage width="narrow">
      {steps}
      <HeadBone />
      {banner ? <BannerBone /> : null}
      <CardBone pad="lg" title={false}>
        <FieldsBone n={fields} textarea={textarea} />
      </CardBone>
    </LoadingPage>
  );
}

/** "Back" link, heading with status pill, and the project tabs (UMKM project pages). */
export function ProjectHeadBones({ sub = true }: { sub?: boolean }) {
  return (
    <>
      <BackBone />
      <HeadBone sub={sub} action={110} />
      <TabsBone />
    </>
  );
}

/** How a business owner sees a volunteer (recommendation profile and the volunteer's preview). */
export function VolunteerViewBones({ banner, ring }: { banner?: boolean; ring?: boolean }) {
  return (
    <>
      {banner ? <BannerBone /> : <BackBone />}
      <PersonBone ring={ring} />
      <SideBone
        left={<CardBone lines={6} />}
        right={
          <>
            <CardBone>
              <div className={s.row}>
                {[120, 96, 140, 110, 88].map((w, i) => (
                  <Bone key={i} w={w} h={26} round />
                ))}
              </div>
            </CardBone>
            <CardBone lines={3} />
          </>
        }
      />
    </>
  );
}

/** Login / registration card. */
export function AuthLoading({ size, fields = 2 }: { size?: "md" | "lg"; fields?: number }) {
  return (
    <AuthShell size={size}>
      <div className={`${s.root} ${s.auth}`}>
        <Status label="Memuat…" />
        <div className={s.lines}>
          <Bone w="min(320px, 80%)" h={32} round={10} />
          <Bone w="min(440px, 96%)" h={16} />
        </div>
        <div className={s.fields}>
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className={s.field}>
              <Bone w={[110, 140, 90, 160][i % 4]} h={14} />
              <Bone h={52} round={14} />
            </div>
          ))}
        </div>
        <Bone h={52} round />
      </div>
    </AuthShell>
  );
}
