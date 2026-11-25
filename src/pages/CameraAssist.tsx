import { useRef, useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { functions } from '@/firebase'
import { useCalc } from '@/state/CalcContext'
import { useAuth } from '@/auth/AuthContext'
import { formatLength } from '@/engine'
import { Badge, Callout, Card, LengthField, LockChip, NumberField } from '@/components/ui'

interface AiReading {
  postCount: number | null
  estimatedHeightFt: number | null
  material: string | null
  style: string | null
  confidence: 'low' | 'medium' | 'high'
  notes: string
}

/**
 * Photo assisted measurement.
 *
 * The photo is used to count posts and judge the fence, never to silently
 * commit a length. A single photo cannot give metric scale without a
 * reference object, so the length is derived from the post count and the
 * spacing the user confirms. The user always sees the number before it is
 * used and can change it.
 */
export function CameraAssistPage({ onNavigate }: { onNavigate: (r: 'pro' | 'calculator') => void }) {
  const { input, update, result } = useCalc()
  const { pro, user } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState<AiReading | null>(null)

  const [postCount, setPostCount] = useState(10)
  const [spacingFt, setSpacingFt] = useState(input.spacingFt)
  const [heightFt, setHeightFt] = useState(input.heightFt)

  const derivedLengthFt = Math.max(0, (postCount - 1) * spacingFt)

  const onFile = (file: File | undefined) => {
    if (!file) return
    setError(null)
    setReading(null)
    const reader = new FileReader()
    reader.onload = () => setImageDataUrl(String(reader.result))
    reader.readAsDataURL(file)
  }

  const analyse = async () => {
    if (!imageDataUrl) return
    setBusy(true)
    setError(null)
    try {
      const analyseFn = httpsCallable<{ imageBase64: string }, AiReading>(functions, 'analyzeFencePhoto')
      const res = await analyseFn({ imageBase64: imageDataUrl })
      const data = res.data
      setReading(data)
      if (data.postCount && data.postCount > 1) setPostCount(data.postCount)
      if (data.estimatedHeightFt && data.estimatedHeightFt > 0) setHeightFt(data.estimatedHeightFt)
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

  if (!pro) {
    return (
      <Card title="Measure from a photo">
        <div className="space-y-3">
          <Callout tone="info" title="A Pro tool">
            Photo measurement uses a vision model to count the posts and judge the fence, then you
            confirm the numbers before anything is used.
          </Callout>
          <button type="button" className="btn btn-primary w-full" onClick={() => onNavigate('pro')}>
            Unlock Pro
            <LockChip label="" />
          </button>
        </div>
      </Card>
    )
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
            {busy ? 'Reading the photo...' : 'Analyse with AI'}
          </button>

          {error && <Callout tone="warn">{error}</Callout>}
        </div>
      </Card>

      {reading && (
        <Card
          title="AI reading"
          action={
            <Badge tone={reading.confidence === 'high' ? 'good' : 'warn'}>
              {reading.confidence} confidence
            </Badge>
          }
        >
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Posts counted</dt>
              <dd className="font-semibold text-ink-100 tnum">{reading.postCount ?? 'not sure'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Estimated height</dt>
              <dd className="font-semibold text-ink-100 tnum">
                {reading.estimatedHeightFt ? `${reading.estimatedHeightFt} ft` : 'not sure'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Material</dt>
              <dd className="font-semibold text-ink-100">{reading.material ?? 'not sure'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">Style</dt>
              <dd className="font-semibold text-ink-100">{reading.style ?? 'not sure'}</dd>
            </div>
          </dl>
          {reading.notes && (
            <p className="mt-3 text-xs leading-relaxed text-ink-300">{reading.notes}</p>
          )}
          <Callout tone="info">
            A photo cannot give metric scale on its own, so the length is worked out from the post
            count and the spacing you confirm below. Always check the number against the fence.
          </Callout>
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
            This replaces the length of the first run. Your current estimate of{' '}
            {formatLength(result.layout.totalRunFt, input.units)} is overwritten when you apply.
          </p>
        </div>
      </Card>

      {!user && (
        <Callout tone="info">
          Sign in so your Pro entitlement follows you to the Android app.
        </Callout>
      )}
    </div>
  )
}
