import { useRef, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useCalc } from '@/state/CalcContext'
import { useEntitlements } from '@/state/EntitlementContext'
import { useI18n } from '@/i18n'
import { formatLength } from '@/engine'
import { CloudAiPausedError, measurePhoto } from '@/lib/ai'
import type { PhotoMeasurement } from '@/lib/ai/types'
import { preparePhoto } from '@/lib/photo'
import { Badge, Callout, Card, LengthField, NumberField } from '@/components/ui'

export function CameraAssistPage({
  onNavigate,
}: {
  onNavigate: (r: 'calculator' | 'subscription') => void
}) {
  const { flavor } = useAuth()
  const { input, update, result } = useCalc()
  const { entitlements, setTier } = useEntitlements()
  const { t } = useI18n()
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
      setError(e instanceof Error ? e.message : t('photoReadErr'))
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
      if (e instanceof CloudAiPausedError) {
        setError(t('cameraCloudAiPausedErr'))
      } else {
        setError(e instanceof Error ? e.message : t('cameraAiError'))
      }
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
      <Card title={t('cameraStep1Title')}>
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
            {imageDataUrl ? t('chooseDifferentPhotoBtn') : t('takeOrChoosePhotoBtn')}
          </button>

          {imageDataUrl && (
            <img
              src={imageDataUrl}
              alt={t('photoAlt')}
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
              ? t('readingPhotoBtn')
              : allowCloudAi
                ? t('analyseWithAiBtn')
                : t('countPostsOnDeviceBtn')}
          </button>

          {flavor === 'foss' ? (
            <Callout tone="info" title={t('onDeviceCounterTitle')}>
              {t('onDeviceCounterBody')}
            </Callout>
          ) : (
            !entitlements.cloudAI && (
              <Callout tone="info" title={t('onDeviceModeTitle')}>
                <p>{t('onDeviceModeBody')}</p>
                <div className="mt-1.5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="min-h-11 text-xs font-semibold text-timber-400 underline"
                    onClick={() => setTier('pro')}
                  >
                    {t('tryProFeaturesBtn')}
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-ink-300 underline"
                    onClick={() => onNavigate('subscription')}
                  >
                    {t('viewPlansBtn')}
                  </button>
                </div>
              </Callout>
            )
          )}

          {error && <Callout tone="warn">{error}</Callout>}
        </div>
      </Card>

      {reading && (
        <Card
          title={t('whatPhotoSaysTitle')}
          action={
            <Badge tone={reading.confidence === 'high' ? 'good' : 'warn'}>
              {t('confidenceBadge', { level: reading.confidence })}
            </Badge>
          }
        >
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">{t('postsCountedLabel')}</dt>
              <dd className="font-semibold text-ink-100 tnum">
                {reading.postCount > 0 ? reading.postCount : t('notSure')}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">{t('estimatedHeightLabel')}</dt>
              <dd className="font-semibold text-ink-100 tnum">
                {reading.heightFt > 0 ? formatLength(reading.heightFt, input.units) : t('notSure')}
              </dd>
            </div>
            {reading.material && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-400">{t('materialLabel')}</dt>
                <dd className="font-semibold text-ink-100">{reading.material}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-ink-400">{t('countedByLabel')}</dt>
              <dd className="font-semibold text-ink-100">
                {reading.source === 'on-device' ? t('countedByPhone') : t('countedByAi')}
              </dd>
            </div>
          </dl>
          {reading.notes && (
            <p className="mt-3 text-xs leading-relaxed text-ink-300">{reading.notes}</p>
          )}
          <Callout tone="info">{t('checkCountNote')}</Callout>
        </Card>
      )}

      <Card title={t('cameraStep2Title')}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label={t('postsInRunLabel')}
              value={postCount}
              onChange={setPostCount}
              min={2}
              max={400}
            />
            <LengthField
              label={t('spacingShortLabel')}
              canonicalFt={spacingFt}
              units={input.units}
              onChange={setSpacingFt}
              min={2}
              max={12}
            />
          </div>

          <LengthField
            label={t('fenceHeightLabel')}
            canonicalFt={heightFt}
            units={input.units}
            onChange={setHeightFt}
            min={2}
            max={12}
          />

          <div className="rounded-xl border border-ink-800 bg-ink-850 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
              {t('calculatedLengthLabel')}
            </p>
            <p className="mt-1 text-2xl font-bold text-timber-400 tnum">
              {formatLength(derivedLengthFt, input.units)}
            </p>
            <p className="mt-1 text-xs text-ink-400">
              {t('spacesSummary', {
                posts: postCount,
                spaces: Math.max(0, postCount - 1),
                len: formatLength(spacingFt, input.units),
              })}
            </p>
          </div>

          <button type="button" className="btn btn-primary w-full" onClick={apply}>
            {t('useInCalculatorBtn')}
          </button>

          <p className="text-xs leading-relaxed text-ink-400">
            {t('cameraOverwriteNote', { len: formatLength(result.layout.totalRunFt, input.units) })}
          </p>
        </div>
      </Card>
    </div>
  )
}
