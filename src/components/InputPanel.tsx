import { useState } from 'react'
import {
  BOARD_PROFILES,
  CONCRETE_BAGS,
  formatLength,
  MAX_SPACING_FT,
  type BoardProfile,
  type ChainLinkCoating,
  type ChainLinkGauge,
  type ConcreteMethod,
  type Exposure,
  type FenceInput,
  type GateInput,
  type RailType,
  type SegmentInput,
} from '@/engine'
import { FENCE_PRESETS } from '@/data/presets'
import { US_FROST_DEPTHS } from '@/data/frost'
import { useCalc } from '@/state/CalcContext'
import { useI18n } from '@/i18n'
import { presetBlurb, presetLabel } from '@/i18n/engineDisplay'
import {
  Badge,
  Callout,
  Card,
  Labeled,
  LengthField,
  NumberField,
  SegmentedControl,
  SelectField,
  Toggle,
} from './ui'

function Section({
  title,
  children,
  open,
  onToggle,
  badge,
}: {
  title: string
  children: React.ReactNode
  open: boolean
  onToggle: () => void
  badge?: React.ReactNode
}) {
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-ink-100">
          {title}
          {badge}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`shrink-0 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        >
          <path d="m3 6 5 5 5-5" />
        </svg>
      </button>
      {open && <div className="space-y-4 border-t border-ink-800 p-4">{children}</div>}
    </Card>
  )
}

let idSeq = 0

export function InputPanel({ onNavigate }: { onNavigate: (r: 'prices') => void }) {
  const { input, update, updateLayout, applyPreset, includeLabor, setIncludeLabor } = useCalc()
  const { t } = useI18n()
  const units = input.units

  const [open, setOpen] = useState<Record<string, boolean>>({
    layout: true,
    height: true,
    holes: false,
    concrete: false,
    materials: false,
    advanced: false,
  })
  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }))

  const updateRun = (
    index: number,
    patch: Partial<Pick<SegmentInput, 'lengthFt' | 'gates'>>,
  ) => {
    const segments = input.layout.segments.map((s, i) => (i === index ? { ...s, ...patch } : s))
    updateLayout({ segments })
  }

  const updateGate = (
    runIndex: number,
    gateIndex: number,
    patch: Partial<Pick<GateInput, 'widthFt' | 'offsetFt'>>,
  ) => {
    const seg = input.layout.segments[runIndex]
    if (!seg) return
    const nextGates = seg.gates.map((g, i) =>
      i === gateIndex
        ? {
            ...g,
            widthFt: patch.widthFt ?? g.widthFt,
            offsetFt: patch.offsetFt ?? g.offsetFt,
          }
        : g,
    )
    updateRun(runIndex, { gates: nextGates })
  }

  const addGate = (runIndex: number) => {
    const seg = input.layout.segments[runIndex]
    if (!seg) return
    const used = seg.gates.reduce((s, g) => s + g.widthFt, 0)
    const remaining = Math.max(0, seg.lengthFt - used)
    const width = Math.min(4, remaining)
    idSeq += 1
    updateRun(runIndex, {
      gates: [
        ...seg.gates,
        { id: `gate-${Date.now()}-${idSeq}`, widthFt: width, offsetFt: 0 },
      ],
    })
  }

  const removeGate = (runIndex: number, gateIndex: number) => {
    const seg = input.layout.segments[runIndex]
    if (!seg) return
    updateRun(runIndex, { gates: seg.gates.filter((_, j) => j !== gateIndex) })
  }

  const addRun = () => {
    idSeq += 1
    updateLayout({
      segments: [
        ...input.layout.segments,
        { id: `run-${Date.now()}-${idSeq}`, lengthFt: 50, gates: [] },
      ],
    })
  }

  const removeRun = (i: number) => {
    if (input.layout.segments.length <= 1) return
    updateLayout({ segments: input.layout.segments.filter((_, j) => j !== i) })
  }

  return (
    <div className="space-y-3">
      {/* ---- fence type ---- */}
      <Card title={t('fenceTypeTitle')}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {FENCE_PRESETS.map((p) => {
            const active = input.fenceType === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                aria-pressed={active}
                data-testid={`preset-${p.id}`}
                className={`rounded-xl border px-3 py-2.5 text-start transition-colors ${
                  active
                    ? 'border-timber-500 bg-timber-500/12'
                    : 'border-ink-700 bg-ink-850 hover:border-ink-600'
                }`}
              >
                <span
                  className={`block text-sm font-semibold ${active ? 'text-timber-400' : 'text-ink-100'}`}
                >
                  {presetLabel(p.id, t)}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-400">
                  {presetBlurb(p.id, t)}
                </span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* ---- layout ---- */}
      <Section
        title={t('fenceRunsTitle')}
        open={open.layout}
        onToggle={() => toggle('layout')}
        badge={
          input.layout.segments.length > 1 ? (
            <Badge tone="good">{t('runsBadge', { count: input.layout.segments.length })}</Badge>
          ) : undefined
        }
      >
        <div className="space-y-4">
          {input.layout.segments.map((seg, i) => (
            <div key={seg.id} className="space-y-3 rounded-xl border border-ink-800 bg-[var(--surface-subtle)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                  {t('runTitle', { num: i + 1 })}
                </span>
                {input.layout.segments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRun(i)}
                    className="text-xs font-medium text-alert-400 hover:underline"
                  >
                    {t('removeBtn')}
                  </button>
                )}
              </div>

              <LengthField
                id={`run-length-${i}`}
                label={t('runLengthLabel')}
                canonicalFt={seg.lengthFt}
                units={units}
                onChange={(ft) => updateRun(i, { lengthFt: ft })}
                min={0}
              />

              {seg.gates.map((g, gi) => (
                <div key={g.id} className="rounded-lg border border-ink-700 bg-ink-900 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-300">
                      {t('gateTitle', { num: gi + 1 })}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeGate(i, gi)}
                      data-testid={`remove-gate-${i}-${gi}`}
                      className="text-xs font-medium text-alert-400 hover:underline"
                    >
                      {t('removeBtn')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <LengthField
                      id={`gate-width-${i}-${gi}`}
                      label={t('gateOpeningLabel')}
                      canonicalFt={g.widthFt}
                      units={units}
                      onChange={(ft) => updateGate(i, gi, { widthFt: ft })}
                      min={0}
                    />
                    <LengthField
                      id={`gate-offset-${i}-${gi}`}
                      label={t('gatePositionLabel')}
                      canonicalFt={g.offsetFt}
                      units={units}
                      onChange={(ft) => updateGate(i, gi, { offsetFt: ft })}
                      min={0}
                    />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => addGate(i)}
                data-testid={i === 0 ? 'add-gate' : `add-gate-${i}`}
                className="btn btn-ghost w-full"
              >
                {t('addGateBtn')}
              </button>
            </div>
          ))}

          <button type="button" onClick={addRun} className="btn btn-ghost w-full">
            {t('addRunBtn')}
          </button>

          <Toggle
            label={t('closedPerimeterLabel')}
            checked={input.layout.closedLoop}
            onChange={(v) => updateLayout({ closedLoop: v })}
            hint={t('closedPerimeterHint')}
          />

          <Callout tone="info">{t('gateCallout')}</Callout>
        </div>
      </Section>

      {/* ---- height and spacing ---- */}
      <Section title={t('heightAndSpacingTitle')} open={open.height} onToggle={() => toggle('height')}>
        <div className="grid grid-cols-2 gap-3">
          <LengthField
            label={t('fenceHeightLabel')}
            canonicalFt={input.heightFt}
            units={units}
            onChange={(ft) => update({ heightFt: ft })}
            min={1}
            max={12}
          />
          <LengthField
            label={t('postSpacingLabel')}
            canonicalFt={input.spacingFt}
            units={units}
            onChange={(ft) => update({ spacingFt: ft })}
            min={2}
            max={12}
          />
        </div>
        <p className="text-xs text-ink-400">
          {t('maxSpacingNote', { max: MAX_SPACING_FT[input.fenceType] })}
        </p>
        <SelectField
          label={t('windExposureLabel')}
          value={input.exposure}
          onChange={(v) => update({ exposure: v as Exposure })}
          options={[
            { value: 'B', label: t('exposureB') },
            { value: 'C', label: t('exposureC') },
            { value: 'D', label: t('exposureD') },
          ]}
          hint={t('windExposureHint')}
        />
      </Section>

      {/* ---- posts and holes ---- */}
      <Section title={t('postsAndHolesTitle')} open={open.holes} onToggle={() => toggle('holes')}>
        <div className="space-y-4">
          {(input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') && (
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label={t('linePostLabel')}
                value={input.woodPostSize}
                onChange={(v) => update({ woodPostSize: v as '4x4' | '6x6' })}
                options={[
                  { value: '4x4', label: t('post4x4Option') },
                  { value: '6x6', label: t('post6x6Option') },
                ]}
              />
              <SelectField
                label={t('terminalPostLabel')}
                value={input.woodTerminalPostSize}
                onChange={(v) => update({ woodTerminalPostSize: v as '4x4' | '6x6' })}
                options={[
                  { value: '4x4', label: t('post4x4Option') },
                  { value: '6x6', label: t('post6x6Option') },
                ]}
              />
            </div>
          )}

          <SelectField
            label={t('frostDepthLabel')}
            value={String(input.frostDepthIn)}
            onChange={(v) => update({ frostDepthIn: Number(v) })}
            options={[
              { value: '0', label: t('frostFreeOption') },
              ...US_FROST_DEPTHS.map((s) => ({
                value: String(s.inches),
                label: t('frostOptionFmt', { name: s.name, inches: s.inches }),
              })),
            ]}
            hint={t('frostHint')}
          />

          <div className="flex items-center justify-between gap-3">
            <Labeled label={t('oneThirdRuleLabel')}>
              <p className="text-xs leading-relaxed text-ink-400">
                {input.embedBasis === 'height' ? t('oneThirdHeightDesc') : t('oneThirdPostDesc')}
              </p>
            </Labeled>
            <div className="w-40 shrink-0">
              <SegmentedControl
                size="sm"
                value={input.embedBasis}
                onChange={(v) => update({ embedBasis: v })}
                options={[
                  { value: 'height', label: t('embedBasisHeight') },
                  { value: 'post', label: t('embedBasisPost') },
                ]}
              />
            </div>
          </div>

          <NumberField
            label={t('gravelBaseLabel')}
            value={input.gravelBaseIn}
            onChange={(v) => update({ gravelBaseIn: v })}
            unit={t('unitInShort')}
            min={0}
            max={12}
            hint={t('gravelBaseHint')}
          />
        </div>
      </Section>

      {/* ---- concrete ---- */}
      <Section title={t('concreteTitle')} open={open.concrete} onToggle={() => toggle('concrete')}>
        <div className="space-y-4">
          <SegmentedControl
            label={t('fillMethodLabel')}
            value={input.concreteMethod}
            onChange={(v) => update({ concreteMethod: v as ConcreteMethod })}
            options={[
              { value: 'full', label: t('fillFull') },
              { value: 'hybrid', label: t('fillHybrid') },
              { value: 'gravel', label: t('fillGravel') },
            ]}
          />
          <p className="-mt-2 text-xs leading-relaxed text-ink-400">
            {input.concreteMethod === 'full' && t('fillFullDesc')}
            {input.concreteMethod === 'hybrid' && t('fillHybridDesc')}
            {input.concreteMethod === 'gravel' && t('fillGravelDesc')}
          </p>

          <SelectField
            label={t('bagSizeLabel')}
            value={String(input.concreteBagLb)}
            onChange={(v) => update({ concreteBagLb: Number(v) as 40 | 50 | 60 | 80 })}
            options={CONCRETE_BAGS.map((b) => ({
              value: String(b.lb),
              label: t('bagOptionFmt', { lb: b.lb, yield: b.yieldFt3 }),
            }))}
            hint={t('bagSizeHint')}
          />
        </div>
      </Section>

      {/* ---- materials ---- */}
      <Section title={t('materialsTitle')} open={open.materials} onToggle={() => toggle('materials')}>
        <div className="space-y-4">
          {(input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') && (
            <>
              <SegmentedControl
                label={t('woodStyleLabel')}
                value={input.woodStyle}
                onChange={(v) => update({ woodStyle: v as FenceInput['woodStyle'] })}
                options={[
                  { value: 'privacy', label: t('woodStylePrivacy') },
                  { value: 'picket', label: t('woodStylePicket') },
                  { value: 'shadowbox', label: t('woodStyleShadowbox') },
                ]}
              />
              <SelectField
                label={t('boardLabel')}
                value={input.boardProfile}
                onChange={(v) => update({ boardProfile: v as BoardProfile })}
                options={Object.entries(BOARD_PROFILES).map(([k, p]) => ({
                  value: k,
                  label: t('boardOptionFmt', { label: p.label, actual: p.actualIn }),
                }))}
              />
              <NumberField
                label={t('boardGapLabel')}
                value={input.boardGapIn}
                onChange={(v) => update({ boardGapIn: v })}
                unit={t('unitInShort')}
                min={0}
                max={4}
                step={0.25}
                hint={t('boardGapHint')}
              />
            </>
          )}

          {input.fenceType === 'chain-link' && (
            <>
              <LengthField
                label={t('fabricHeightLabel')}
                canonicalFt={input.fabricHeightFt}
                units={units}
                onChange={(ft) => update({ fabricHeightFt: ft })}
                min={3}
                max={10}
              />
              <SelectField
                label={t('wireGaugeLabel')}
                value={input.chainGauge}
                onChange={(v) => update({ chainGauge: v as ChainLinkGauge })}
                options={[
                  { value: '11.5', label: t('gauge115') },
                  { value: '9', label: t('gauge9') },
                  { value: '6', label: t('gauge6') },
                ]}
              />
              <SelectField
                label={t('coatingLabel')}
                value={input.chainCoating}
                onChange={(v) => update({ chainCoating: v as ChainLinkCoating })}
                options={[
                  { value: 'gbw', label: t('coatingGbw') },
                  { value: 'gaw', label: t('coatingGaw') },
                  { value: 'vinyl', label: t('coatingVinyl') },
                ]}
                hint={t('coatingHint')}
              />
              <Toggle
                label={t('privacySlatsLabel')}
                checked={input.privacySlats}
                onChange={(v) => update({ privacySlats: v })}
                hint={t('privacySlatsHint')}
              />
              <Toggle
                label={t('bottomTensionWireLabel')}
                checked={input.bottomWire}
                onChange={(v) => update({ bottomWire: v })}
              />
              <SelectField
                label={t('topRailLengthLabel')}
                value={String(input.topRailLengthFt)}
                onChange={(v) => update({ topRailLengthFt: Number(v) as 10 | 21 })}
                options={[
                  { value: '21', label: t('topRail21') },
                  { value: '10', label: t('topRail10') },
                ]}
              />
            </>
          )}

          {input.fenceType === 'vinyl' && (
            <>
              <SegmentedControl
                label={t('panelWidthLabel')}
                value={String(input.panelWidthFt)}
                onChange={(v) => update({ panelWidthFt: Number(v) as 6 | 8 })}
                options={[
                  { value: '6', label: formatLength(6, units, { decimals: units === 'metric' ? 2 : 0 }) },
                  { value: '8', label: formatLength(8, units, { decimals: units === 'metric' ? 2 : 0 }) },
                ]}
              />
              <SelectField
                label={t('panelStyleLabel')}
                value={input.panelStyle}
                onChange={(v) => update({ panelStyle: v as FenceInput['panelStyle'] })}
                options={[
                  { value: 'privacy', label: t('woodStylePrivacy') },
                  { value: 'semi-privacy', label: t('panelSemiPrivacy') },
                  { value: 'picket', label: t('woodStylePicket') },
                ]}
              />
              <SelectField
                label={t('postCapLabel')}
                value={input.postCapStyle}
                onChange={(v) => update({ postCapStyle: v as FenceInput['postCapStyle'] })}
                options={[
                  { value: 'flat', label: t('capFlat') },
                  { value: 'new-england', label: t('capNewEngland') },
                  { value: 'gothic', label: t('capGothic') },
                ]}
              />
              <Callout tone="info">{t('vinylSlopeCallout')}</Callout>
            </>
          )}

          {input.fenceType === 'rail' && (
            <>
              <SegmentedControl
                label={t('railTypeLabel')}
                value={input.railType}
                onChange={(v) => update({ railType: v as RailType })}
                options={[
                  { value: '2-rail', label: t('rail2') },
                  { value: '3-rail', label: t('rail3') },
                ]}
              />
              <SelectField
                label={t('speciesLabel')}
                value={input.railSpecies}
                onChange={(v) => update({ railSpecies: v as FenceInput['railSpecies'] })}
                options={[
                  { value: 'pt', label: t('speciesPt') },
                  { value: 'cedar', label: t('speciesCedar') },
                  { value: 'locust', label: t('speciesLocust') },
                ]}
              />
              <SegmentedControl
                label={t('postSpacingLabel')}
                value={String(input.railSpacingFt)}
                onChange={(v) => update({ railSpacingFt: Number(v) as 8 | 10, spacingFt: Number(v) })}
                options={[
                  { value: '8', label: formatLength(8, units, { decimals: units === 'metric' ? 2 : 0 }) },
                  { value: '10', label: formatLength(10, units, { decimals: units === 'metric' ? 2 : 0 }) },
                ]}
              />
              <SelectField
                label={t('meshLabel')}
                value={input.meshRoll}
                onChange={(v) => update({ meshRoll: v as FenceInput['meshRoll'] })}
                options={[
                  { value: 'none', label: t('meshNone') },
                  { value: 'welded-2x4', label: t('meshWelded') },
                  { value: 'hex-8ft', label: t('meshHex') },
                  { value: 'chicken', label: t('meshChicken') },
                ]}
              />
              <Callout tone="info">{t('railGravelCallout')}</Callout>
            </>
          )}
        </div>
      </Section>

      {/* ---- waste and prices ---- */}
      <Section title={t('wasteAndPricesTitle')} open={open.advanced} onToggle={() => toggle('advanced')}>
        <div className="space-y-4">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="label mb-0">{t('wasteAllowanceLabel')}</span>
            </div>
            <NumberField
              label={t('wasteAllowanceLabel')}
              value={input.wasteFraction * 100}
              onChange={(v) => update({ wasteFraction: v / 100 })}
              unit="%"
              min={0}
              max={50}
              step={1}
            />
            <p className="mt-1 text-xs leading-relaxed text-ink-400">{t('wasteAllowanceHint')}</p>
          </div>

          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="label mb-0">{t('installedLabourSection')}</span>
            </div>
            <Toggle
              label={t('includeInstalledLabour')}
              checked={includeLabor}
              onChange={setIncludeLabor}
              hint={t('includeInstalledLabourHint')}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="label mb-0">{t('yourPricesLabel')}</span>
            </div>
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => onNavigate('prices')}
            >
              {t('openPriceBookBtn')}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-ink-400">{t('priceGuideNote')}</p>
          </div>

          <Callout tone="info">{t('priceExpiryCallout')}</Callout>
        </div>
      </Section>
    </div>
  )
}
