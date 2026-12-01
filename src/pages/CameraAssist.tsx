import { useRef, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useCalc } from '@/state/CalcContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { formatLength } from '@/engine'
import { measurePhoto } from '@/lib/ai'
import type { PhotoMeasurement } from '@/lib/ai/types'
import { preparePhoto } from '@/lib/photo'
import { Badge, Callout, Card, LengthField, NumberField } from '@/components/ui'

/**
 * Photo assisted measurement.
 *
 * The photo is used to count posts and judge the fence, never to silently
 * commit a length. The phone counts the posts itself when it can, and the
 * length is derived from the post count and the spacing the user confirms.
 * The user always sees the number before it is used and can change it.
 */
export function CameraAssistPage({
  onNavigate,
}: {
  onNavigate: (r: 'calculator' | 'subscription') => void
}) {
  const { flavor } = useAuth()
  const { input, update, result } = useCalc()
  const { entitlements, setTier } = useEntitlements()
  const allowCloudAi = flavor === 'play' && entitlements.cloudAI
  const fileRef = useRef<HTMLInputElement>(null)

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [photoSize, setPhotoSize] = useState({ width: 0, height: 0 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState<PhotoMeasurement | null>(null)

  const [postCount, setPostCount] = useState(10)
  const [spacingFt, setSpacingFt] = useState(input.spacingFt)
  const [heightFt, setHeightFt] = useState(input.heightFt)

  const derivedLengthFt = Math.max(0, (postCount - 1) * spacingFt)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setReading(null)
    try {
      const prepared = await preparePhoto(file)
      setImageDataUrl(prepared.dataUrl)
      setPhotoSize({ width: prepared.width, height: prepared.height })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That photo could not be read.')
    }
  }

  const analyse = async () => {
    if (!imageDataUrl) return
    setBusy(true)
    setError(null)
    try {
      const measurement = await measurePhoto(
        {
          dataUrl: imageDataUrl,
          width: photoSize.width,
          height: photoSize.height,
        },
        { allowCloud: allowCloudAi },
      )
      setReading(measurement)
      if (measurement.postCount > 1) setPostCount(measurement.postCount)
      if (measurement.heightFt > 0) setHeightFt(measurement.heightFt)
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'The AI service could not be reached. You can still enter the post count by hand below.',
      )
    } finally {
      setBusy(false)
    }
  }

  const apply = () => {
    const segments = input.layout.segments.map((s, i) =>
      i === 0 ? { ...s, lengthFt: derivedLengthFt } : s,
    )
    update({ layout: { ...input.layout, segments } })
    update({ spacingFt, heightFt })
    onNavigate('calculator')
  }

  return (
    <div className="space-y-3">
      <Card title="1. Take a photo of the fence">
        <div className="space-y-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => fileRef.current?.click()}
          >
            {imageDataUrl ? 'Choose a different photo' : 'Take or choose a photo'}
          </button>

          {imageDataUrl && (
            <img
              src={imageDataUrl}
              alt="The fence you photographed"
              className="max-h-64 w-full rounded-xl border border-ink-800 object-cover"
            />
          )}

          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={!imageDataUrl || busy}
            onClick={() => void analyse()}
          >
            {busy
              ? 'Reading the photo...'
              : allowCloudAi
                ? 'Analyse with AI'
                : 'Count posts on device'}
          </button>

          {flavor === 'foss' ? (
            <Callout tone="info" title="On-device post counter">
              Post counting runs locally on your phone so your job photos never leave this device.
            </Callout>
          ) : !entitlements.cloudAI && (
            <Callout tone="info" title="On-device mode">
              <p>
                Post counting runs locally on your phone. Cloud AI vision fallback is available on
                the Pro plan.
              </p>
              <div className="mt-1.5 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="min-h-11 text-xs font-semibold text-timber-400 underline"
                  onClick={() => setTier('pro')}
                >
                  Try Pro features
                </button>
                <button
                  type="button"
                  className="text-xs font-semibold text-ink-300 underline"
                  onClick={() => onNavigate('subscription')}
                >
                  View plans
                </button>
              </div>
            </Callout>
          )}

          {error && <Callout tone="warn">{error}</Callout>}
        </div>
      </Card>

      {reading && (
        <Card
          title="What the photo says"
          action={
            <Badge tone={reading.confidence === 'high' ? 'good' : 'warn'}>
              {reading.confidence} confidence
            </Badge>
          }
        >
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Posts counted</dt>
              <dd className="font-semibold text-ink-100 tnum">
                {reading.postCount > 0 ? reading.postCount : 'not sure'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Estimated height</dt>
              <dd className="font-semibold text-ink-100 tnum">
                {reading.heightFt > 0 ? formatLength(reading.heightFt, input.units) : 'not sure'}
              </dd>
            </div>
            {reading.material && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-400">Material</dt>
                <dd className="font-semibold text-ink-100">{reading.material}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Counted by</dt>
              <dd className="font-semibold text-ink-100">
                {reading.source === 'on-device' ? 'this phone' : 'the AI'}
              </dd>
            </div>
          </dl>
          {reading.notes && (
            <p className="mt-3 text-xs leading-relaxed text-ink-300">{reading.notes}</p>
          )}
          <Callout tone="info">Check the count against the fence.</Callout>
        </Card>
      )}

      <Card title="2. Confirm the numbers">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Posts in the run"
              value={postCount}
              onChange={setPostCount}
              min={2}
              max={400}
            />
            <LengthField
              label="Spacing"
              canonicalFt={spacingFt}
              units={input.units}
              onChange={setSpacingFt}
              min={2}
              max={12}
            />
          </div>

          <LengthField
            label="Fence height"
            canonicalFt={heightFt}
            units={input.units}
            onChange={setHeightFt}
            min={2}
            max={12}
          />

          <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
              Calculated length
            </p>
            <p className="mt-1 text-2xl font-bold text-timber-400 tnum">
              {formatLength(derivedLengthFt, input.units)}
            </p>
            <p className="mt-1 text-xs text-ink-400">
              {postCount} posts means {Math.max(0, postCount - 1)} spaces of{' '}
              {formatLength(spacingFt, input.units)}.
            </p>
          </div>

          <button type="button" className="btn btn-primary w-full" onClick={apply}>
            Use this in the calculator
          </button>

          <p className="text-xs leading-relaxed text-ink-400">
            Replaces the first run. Your current estimate of{' '}
            {formatLength(result.layout.totalRunFt, input.units)} is overwritten.
          </p>
        </div>
      </Card>
    </div>
  )
}
