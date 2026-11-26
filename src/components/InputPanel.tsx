import { useState } from 'react'
import {
  BOARD_PROFILES,
  CONCRETE_BAGS,
  MAX_SPACING_FT,
  type BoardProfile,
  type ChainLinkCoating,
  type ChainLinkGauge,
  type ConcreteMethod,
  type Exposure,
  type FenceInput,
  type RailType,
} from '@/engine'
import { FENCE_PRESETS } from '@/data/presets'
import { US_FROST_DEPTHS } from '@/data/frost'
import { useCalc } from '@/state/CalcContext'
import { useAuth } from '@/auth/AuthContext'
import {
  Badge,
  Callout,
  Card,
  Labeled,
  LengthField,
  LockChip,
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
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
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

export function InputPanel({ onNavigate }: { onNavigate: (r: 'prices') => void }) {
  const { input, update, updateLayout, applyPreset, includeLabor, setIncludeLabor } = useCalc()
  const { pro } = useAuth()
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

  const run = input.layout.segments[0]
  const gates = run?.gates ?? []

  const updateRun = (index: number, patch: Partial<{ lengthFt: number; gates: typeof gates }>) => {
    const segments = input.layout.segments.map((s, i) => (i === index ? { ...s, ...patch } : s))
    updateLayout({ segments })
  }

  const updateGate = (gateIndex: number, patch: { widthFt?: number; offsetFt?: number }) => {
    const nextGates = gates.map((g, i) =>
      i === gateIndex
        ? {
            ...g,
            widthFt: patch.widthFt ?? g.widthFt,
            offsetFt: patch.offsetFt ?? g.offsetFt,
          }
        : g,
    )
    updateRun(0, { gates: nextGates })
  }

  const addGate = () => {
    const used = gates.reduce((s, g) => s + g.widthFt, 0)
    const remaining = Math.max(0, (run?.lengthFt ?? 0) - used)
    const width = Math.min(4, remaining)
    updateRun(0, {
      gates: [
        ...gates,
        { id: `gate-${Date.now()}`, widthFt: width, offsetFt: 0 },
      ],
    })
  }

  const removeGate = (i: number) => updateRun(0, { gates: gates.filter((_, j) => j !== i) })

  const addRun = () => {
    updateLayout({
      segments: [
        ...input.layout.segments,
        { id: `run-${Date.now()}`, lengthFt: 50, gates: [] },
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
      <Card title="Fence type">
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
                className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-timber-500 bg-timber-500/12'
                    : 'border-ink-700 bg-ink-850 hover:border-ink-600'
                }`}
              >
                <span
                  className={`block text-sm font-semibold ${active ? 'text-timber-400' : 'text-ink-100'}`}
                >
                  {p.label}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-400">{p.blurb}</span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* ---- layout ---- */}
      <Section
        title="Fence runs"
        open={open.layout}
        onToggle={() => toggle('layout')}
        badge={
          input.layout.segments.length > 1 ? (
            <Badge tone="good">{input.layout.segments.length} runs</Badge>
          ) : undefined
        }
      >
        <div className="space-y-4">
          {input.layout.segments.map((seg, i) => (
            <div key={seg.id} className="space-y-3 rounded-xl border border-ink-800 bg-ink-850/60 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                  Run {i + 1}
                </span>
                {input.layout.segments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRun(i)}
                    className="text-xs font-medium text-alert-400 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              <LengthField
                id={`run-length-${i}`}
                label="Run length"
                canonicalFt={seg.lengthFt}
                units={units}
                onChange={(ft) => updateRun(i, { lengthFt: ft })}
                min={0}
              />

              {seg.gates.map((g, gi) => (
                <div key={g.id} className="rounded-lg border border-ink-700 bg-ink-900 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-300">Gate {gi + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeGate(gi)}
                      className="text-xs font-medium text-alert-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <LengthField
                      label="Opening"
                      canonicalFt={g.widthFt}
                      units={units}
                      onChange={(ft) => updateGate(gi, { widthFt: ft })}
                      min={0}
                    />
                    <LengthField
                      label="Position"
                      canonicalFt={g.offsetFt}
                      units={units}
                      onChange={(ft) => updateGate(gi, { offsetFt: ft })}
                      min={0}
                    />
                  </div>
                </div>
              ))}

              {i === 0 && (
                <button
                  type="button"
                  onClick={addGate}
                  data-testid="add-gate"
                  className="btn btn-ghost w-full"
                >
                  + Add gate opening
                </button>
              )}
            </div>
          ))}

          <button type="button" onClick={addRun} className="btn btn-ghost w-full">
            + Add a run (creates a corner post)
          </button>

          <Toggle
            label="Closed perimeter"
            checked={input.layout.closedLoop}
            onChange={(v) => updateLayout({ closedLoop: v })}
            hint="Every run joins the next, so there are no end posts, only corners."
          />

          <Callout tone="info">
            A gate opening uses up fence length but not fence material. The two posts either side of
            it are counted as gate posts and are set 6in deeper than the rest.
          </Callout>
        </div>
      </Section>

      {/* ---- height and spacing ---- */}
      <Section title="Height and spacing" open={open.height} onToggle={() => toggle('height')}>
        <div className="grid grid-cols-2 gap-3">
          <LengthField
            label="Fence height"
            canonicalFt={input.heightFt}
            units={units}
            onChange={(ft) => update({ heightFt: ft })}
            min={1}
            max={12}
          />
          <LengthField
            label="Post spacing"
            canonicalFt={input.spacingFt}
            units={units}
            onChange={(ft) => update({ spacingFt: ft })}
            min={2}
            max={12}
          />
        </div>
        <p className="text-xs text-ink-400">
          Maximum on centre for this fence type is {MAX_SPACING_FT[input.fenceType]}ft.
        </p>
        <SelectField
          label="Wind exposure"
          value={input.exposure}
          onChange={(v) => update({ exposure: v as Exposure })}
          options={[
            { value: 'B', label: 'B - suburban, sheltered' },
            { value: 'C', label: 'C - open terrain' },
            { value: 'D', label: 'D - coastal, flat' },
          ]}
          hint="Exposure C and D reduces spacing on solid fences to 6ft."
        />
      </Section>

      {/* ---- posts and holes ---- */}
      <Section title="Posts and holes" open={open.holes} onToggle={() => toggle('holes')}>
        <div className="space-y-4">
          {(input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') && (
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Line post"
                value={input.woodPostSize}
                onChange={(v) => update({ woodPostSize: v as '4x4' | '6x6' })}
                options={[
                  { value: '4x4', label: '4x4 (3.5in actual)' },
                  { value: '6x6', label: '6x6 (5.5in actual)' },
                ]}
              />
              <SelectField
                label="End / corner post"
                value={input.woodTerminalPostSize}
                onChange={(v) => update({ woodTerminalPostSize: v as '4x4' | '6x6' })}
                options={[
                  { value: '4x4', label: '4x4 (3.5in actual)' },
                  { value: '6x6', label: '6x6 (5.5in actual)' },
                ]}
              />
            </div>
          )}

          <SelectField
            label="Frost depth"
            value={String(input.frostDepthIn)}
            onChange={(v) => update({ frostDepthIn: Number(v) })}
            options={[
              { value: '0', label: 'None / frost free' },
              ...US_FROST_DEPTHS.map((s) => ({
                value: String(s.inches),
                label: `${s.name} - ${s.inches}in`,
              })),
            ]}
            hint={`Posts are set below the frost line plus 6in. Current setting: ${input.frostDepthIn}in.`}
          />

          <div className="flex items-center justify-between gap-3">
            <Labeled label="One third rule">
              <p className="text-xs leading-relaxed text-ink-400">
                {input.embedBasis === 'height'
                  ? 'One third of the above-grade fence height.'
                  : 'One third of the total post length.'}
              </p>
            </Labeled>
            <div className="w-40 shrink-0">
              <SegmentedControl
                size="sm"
                value={input.embedBasis}
                onChange={(v) => update({ embedBasis: v })}
                options={[
                  { value: 'height', label: 'Height' },
                  { value: 'post', label: 'Post' },
                ]}
              />
            </div>
          </div>

          <NumberField
            label="Gravel drainage base"
            value={input.gravelBaseIn}
            onChange={(v) => update({ gravelBaseIn: v })}
            unit="in"
            min={0}
            max={12}
            hint="Gravel at the bottom of the hole lets water drain. It is separate from the frost line buffer."
          />
        </div>
      </Section>

      {/* ---- concrete ---- */}
      <Section title="Concrete" open={open.concrete} onToggle={() => toggle('concrete')}>
        <div className="space-y-4">
          <SegmentedControl
            label="Fill method"
            value={input.concreteMethod}
            onChange={(v) => update({ concreteMethod: v as ConcreteMethod })}
            options={[
              { value: 'full', label: 'Full' },
              { value: 'hybrid', label: 'Hybrid' },
              { value: 'gravel', label: 'Gravel' },
            ]}
          />
          <p className="-mt-2 text-xs leading-relaxed text-ink-400">
            {input.concreteMethod === 'full' && 'The whole hole above the gravel is filled with concrete.'}
            {input.concreteMethod === 'hybrid' &&
              'Only the top third is concrete, the rest is compacted gravel. Common on rocky ground.'}
            {input.concreteMethod === 'gravel' &&
              'No concrete. The post is set in compacted gravel, which is standard for split rail.'}
          </p>

          <SelectField
            label="Bag size"
            value={String(input.concreteBagLb)}
            onChange={(v) => update({ concreteBagLb: Number(v) as 40 | 50 | 60 | 80 })}
            options={CONCRETE_BAGS.map((b) => ({
              value: String(b.lb),
              label: `${b.lb}lb - ${b.yieldFt3} ft3 per bag`,
            }))}
            hint="Yields are from the Quikrete data sheet. The 50lb bag is fast-setting, not a standard mix."
          />
        </div>
      </Section>

      {/* ---- materials ---- */}
      <Section title="Materials" open={open.materials} onToggle={() => toggle('materials')}>
        <div className="space-y-4">
          {(input.fenceType === 'wood-privacy' || input.fenceType === 'wood-picket') && (
            <>
              <SegmentedControl
                label="Style"
                value={input.woodStyle}
                onChange={(v) => update({ woodStyle: v as FenceInput['woodStyle'] })}
                options={[
                  { value: 'privacy', label: 'Privacy' },
                  { value: 'picket', label: 'Picket' },
                  { value: 'shadowbox', label: 'Shadowbox' },
                ]}
              />
              <SelectField
                label="Board"
                value={input.boardProfile}
                onChange={(v) => update({ boardProfile: v as BoardProfile })}
                options={Object.entries(BOARD_PROFILES).map(([k, p]) => ({
                  value: k,
                  label: `${p.label} - ${p.actualIn}in wide`,
                }))}
              />
              <NumberField
                label="Gap between boards"
                value={input.boardGapIn}
                onChange={(v) => update({ boardGapIn: v })}
                unit="in"
                min={0}
                max={4}
                step={0.25}
                hint="0in butts boards together for a privacy fence."
              />
            </>
          )}

          {input.fenceType === 'chain-link' && (
            <>
              <LengthField
                label="Fabric height"
                canonicalFt={input.fabricHeightFt}
                units={units}
                onChange={(ft) => update({ fabricHeightFt: ft })}
                min={3}
                max={10}
              />
              <SelectField
                label="Wire gauge"
                value={input.chainGauge}
                onChange={(v) => update({ chainGauge: v as ChainLinkGauge })}
                options={[
                  { value: '11.5', label: '11.5ga - standard residential' },
                  { value: '9', label: '9ga - heavy duty' },
                  { value: '6', label: '6ga - commercial' },
                ]}
              />
              <SelectField
                label="Coating"
                value={input.chainCoating}
                onChange={(v) => update({ chainCoating: v as ChainLinkCoating })}
                options={[
                  { value: 'gbw', label: 'GBW - galvanised, standard' },
                  { value: 'gaw', label: 'GAW - galvanised after weld (coastal)' },
                  { value: 'vinyl', label: 'Vinyl coated' },
                ]}
                hint="GAW costs about 15-20% more and roughly doubles the life in coastal air."
              />
              <Toggle
                label="Privacy slats"
                checked={input.privacySlats}
                onChange={(v) => update({ privacySlats: v })}
                hint="Slats add wind load, so spacing drops to 8ft."
              />
              <Toggle
                label="Bottom tension wire"
                checked={input.bottomWire}
                onChange={(v) => update({ bottomWire: v })}
              />
              <SelectField
                label="Top rail length"
                value={String(input.topRailLengthFt)}
                onChange={(v) => update({ topRailLengthFt: Number(v) as 10 | 21 })}
                options={[
                  { value: '21', label: '21ft stick with swaged end' },
                  { value: '10', label: '10ft section with sleeve' },
                ]}
              />
            </>
          )}

          {input.fenceType === 'vinyl' && (
            <>
              <SegmentedControl
                label="Panel width"
                value={String(input.panelWidthFt)}
                onChange={(v) => update({ panelWidthFt: Number(v) as 6 | 8 })}
                options={[
                  { value: '6', label: '6ft' },
                  { value: '8', label: '8ft' },
                ]}
              />
              <SelectField
                label="Panel style"
                value={input.panelStyle}
                onChange={(v) => update({ panelStyle: v as FenceInput['panelStyle'] })}
                options={[
                  { value: 'privacy', label: 'Privacy' },
                  { value: 'semi-privacy', label: 'Semi-privacy' },
                  { value: 'picket', label: 'Picket' },
                ]}
              />
              <SelectField
                label="Post cap"
                value={input.postCapStyle}
                onChange={(v) => update({ postCapStyle: v as FenceInput['postCapStyle'] })}
                options={[
                  { value: 'flat', label: 'Flat' },
                  { value: 'new-england', label: 'New England' },
                  { value: 'gothic', label: 'Gothic' },
                ]}
              />
              <Callout tone="info">
                Rigid vinyl cannot be racked on a slope, so the fence steps down the slope instead of
                following it. The last panel in each run is cut to fit.
              </Callout>
            </>
          )}

          {input.fenceType === 'rail' && (
            <>
              <SegmentedControl
                label="Rail type"
                value={input.railType}
                onChange={(v) => update({ railType: v as RailType })}
                options={[
                  { value: '2-rail', label: '2-rail' },
                  { value: '3-rail', label: '3-rail' },
                ]}
              />
              <SelectField
                label="Species"
                value={input.railSpecies}
                onChange={(v) => update({ railSpecies: v as FenceInput['railSpecies'] })}
                options={[
                  { value: 'pt', label: 'Treated pine' },
                  { value: 'cedar', label: 'Cedar' },
                  { value: 'locust', label: 'Black locust' },
                ]}
              />
              <SegmentedControl
                label="Post spacing"
                value={String(input.railSpacingFt)}
                onChange={(v) => update({ railSpacingFt: Number(v) as 8 | 10, spacingFt: Number(v) })}
                options={[
                  { value: '8', label: '8ft' },
                  { value: '10', label: '10ft' },
                ]}
              />
              <SelectField
                label="Livestock mesh"
                value={input.meshRoll}
                onChange={(v) => update({ meshRoll: v as FenceInput['meshRoll'] })}
                options={[
                  { value: 'none', label: 'None' },
                  { value: 'welded-2x4', label: 'Welded 2x4 mesh' },
                  { value: 'hex-8ft', label: 'Hexagonal chicken wire' },
                  { value: 'chicken', label: 'Chicken wire' },
                ]}
              />
              <Callout tone="info">
                Split rail posts are normally backfilled with tamped gravel rather than concrete,
                which keeps water away from the end grain.
              </Callout>
            </>
          )}
        </div>
      </Section>

      {/* ---- waste and prices ---- */}
      <Section title="Waste and prices" open={open.advanced} onToggle={() => toggle('advanced')}>
        <div className="space-y-4">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="label mb-0">Waste allowance</span>
              {!pro && <LockChip label="Pro" />}
            </div>
            <NumberField
              label="Waste allowance"
              value={input.wasteFraction * 100}
              onChange={(v) => update({ wasteFraction: v / 100 })}
              unit="%"
              min={0}
              max={50}
              step={1}
              disabled={!pro}
            />
            {!pro && (
              <p className="mt-1 text-xs leading-relaxed text-ink-400">
                The free version uses the standard allowance for this material. Pro lets you set your
                own.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="label mb-0">Installed labour</span>
              {!pro && <LockChip label="Pro" />}
            </div>
            <Toggle
              label="Include installed labour"
              checked={includeLabor}
              onChange={setIncludeLabor}
              disabled={!pro}
              hint={
                pro
                  ? 'Adds what your crew costs per foot, using the rate in your price book.'
                  : 'Pro adds installed labour, priced with the rate in your own price book.'
              }
            />
          </div>

          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="label mb-0">Your prices</span>
              {!pro && <LockChip label="Pro" />}
            </div>
            {pro ? (
              <button
                type="button"
                className="btn btn-ghost w-full"
                onClick={() => onNavigate('prices')}
              >
                Open your price book
              </button>
            ) : (
              <p className="text-xs leading-relaxed text-ink-400">
                Every price here comes from a contractor price guide dated 24 May 2026. Pro lets you
                replace them with the prices you actually pay.
              </p>
            )}
          </div>

          <Callout tone="info">
            Costs are ranges from a contractor price guide dated 24 May 2026, so they are a
            budgeting guide rather than a quote. Prices expire - check your supplier.
          </Callout>
        </div>
      </Section>
    </div>
  )
}
