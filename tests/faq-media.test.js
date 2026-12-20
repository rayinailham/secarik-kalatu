import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  GUIDE_IMAGE_MAX_BYTES,
  GUIDE_VIDEO_MAX_BYTES,
  guideMediaPathMatches,
  guideMediaUrl,
  isSafeGuideMediaPath,
  parseStoredGuideMedia,
  serializeDraftGuideMediaItem,
  validateGuideMediaFile,
  validateGuideMediaUploadSpec,
} from '../src/lib/faq-media.js'
import { signature } from '../src/lib/server/auth.js'
import {
  collectUnclaimedStagedGuidePaths,
  readGuideMediaTicketWithSecret,
  resolveFaqEntriesMediaWithSecret,
  signGuideMediaTicketWithSecret,
} from '../src/lib/server/faq-media-tickets.js'

const SECRET = 'test-session-secret-for-faq-media'
const SUPABASE_URL = 'https://duhtzryumjkdyryyoqng.supabase.co'
const UUID_1 = '11111111-1111-4111-8111-111111111111'
const UUID_2 = '22222222-2222-4222-8222-222222222222'
const ROW_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const ROW_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

test('guide media upload spec enforces allowed MIME types, byte limits, and dimensions', () => {
  assert.deepEqual(
    validateGuideMediaUploadSpec({ mime: 'image/webp', size: GUIDE_IMAGE_MAX_BYTES, width: 1200, height: 1600 }),
    { ok: true, kind: 'image', ext: 'webp', mime: 'image/webp', size: GUIDE_IMAGE_MAX_BYTES, width: 1200, height: 1600 }
  )
  assert.equal(validateGuideMediaUploadSpec({ mime: 'image/jpeg', size: GUIDE_IMAGE_MAX_BYTES + 1 }).ok, false)
  assert.equal(validateGuideMediaUploadSpec({ mime: 'image/gif', size: 1024 }).ok, false)
  assert.equal(validateGuideMediaUploadSpec({ mime: 'image/svg+xml', size: 512 }).ok, false)

  assert.deepEqual(
    validateGuideMediaUploadSpec({ mime: 'video/mp4', size: GUIDE_VIDEO_MAX_BYTES, width: null, height: null }),
    { ok: true, kind: 'video', ext: 'mp4', mime: 'video/mp4', size: GUIDE_VIDEO_MAX_BYTES, width: null, height: null }
  )
  assert.equal(validateGuideMediaUploadSpec({ mime: 'video/webm', size: GUIDE_VIDEO_MAX_BYTES + 1 }).ok, false)
  assert.equal(validateGuideMediaUploadSpec({ mime: 'video/quicktime', size: 1024 }).ok, false)
  assert.equal(validateGuideMediaUploadSpec({ mime: 'image/png', size: 0 }).ok, false)
  assert.equal(validateGuideMediaUploadSpec({ mime: 'image/png', size: 1000, width: 100, height: null }).ok, false)
  assert.equal(validateGuideMediaUploadSpec({ mime: 'image/png', size: 1000, width: -1, height: 100 }).ok, false)
})

test('browser file preflight handles codecs suffix and safe extension fallback', () => {
  assert.equal(validateGuideMediaFile({ type: 'video/webm;codecs=vp9', name: 'clip.webm', size: 1024 }).ok, true)
  const inferred = validateGuideMediaFile({ type: '', name: 'step.jpg', size: 2048 })
  assert.equal(inferred.ok, true)
  if (inferred.ok === true) assert.equal(inferred.mime, 'image/jpeg')
  assert.equal(validateGuideMediaFile({ type: '', name: 'bad.exe', size: 2048 }).ok, false)
})

test('safe paths and project bucket URLs reject arbitrary URLs, traversal, and wrong extensions', () => {
  const safePhoto = `guide/${UUID_1}.webp`
  const safeVideo = `guide/${UUID_2}.mp4`
  assert.equal(isSafeGuideMediaPath(safePhoto), true)
  assert.equal(guideMediaPathMatches(safePhoto, 'image', 'image/webp'), true)
  assert.equal(guideMediaPathMatches(safePhoto, 'video', 'video/mp4'), false)
  assert.equal(guideMediaPathMatches(safeVideo, 'video', 'video/mp4'), true)

  assert.equal(isSafeGuideMediaPath(`../${UUID_1}.webp`), false)
  assert.equal(isSafeGuideMediaPath(`photos/${UUID_1}.webp`), false)
  assert.equal(isSafeGuideMediaPath('https://evil.example/a.mp4'), false)

  assert.equal(
    guideMediaUrl(safePhoto, `${SUPABASE_URL}/`),
    `${SUPABASE_URL}/storage/v1/object/public/guide-media/guide/${UUID_1}.webp`
  )
  assert.equal(guideMediaUrl('https://evil.example/a.mp4', SUPABASE_URL), null)
  assert.equal(guideMediaUrl(safePhoto, 'javascript:alert(1)'), null)
})

test('parseStoredGuideMedia sanitizes database rows and drops untrusted items', () => {
  const valid = {
    id: UUID_1,
    kind: 'video',
    path: `guide/${UUID_1}.mp4`,
    mime: 'video/mp4',
    size: 1_500_000,
    caption: ' Langkah 1 ',
    width: 1080,
    height: 1920,
  }
  const parsed = parseStoredGuideMedia([
    valid,
    { ...valid, id: UUID_2, path: 'https://evil.example/x.mp4' },
    { ...valid, id: UUID_2, path: `guide/${UUID_2}.jpg`, kind: 'image', mime: 'image/jpeg', size: GUIDE_IMAGE_MAX_BYTES + 10 },
    null,
  ], SUPABASE_URL)

  assert.equal(parsed.length, 1)
  assert.deepEqual(parsed[0], {
    id: UUID_1,
    kind: 'video',
    path: `guide/${UUID_1}.mp4`,
    mime: 'video/mp4',
    size: 1_500_000,
    caption: 'Langkah 1',
    width: 1080,
    height: 1920,
    url: `${SUPABASE_URL}/storage/v1/object/public/guide-media/guide/${UUID_1}.mp4`,
  })
})

test('signed guide media tickets verify HMAC, domain separation, and expiry', () => {
  const now = 1_800_000_000_000
  const ticketPayload = {
    id: UUID_1,
    path: `guide/${UUID_1}.mp4`,
    kind: /** @type {const} */ ('video'),
    mime: /** @type {const} */ ('video/mp4'),
    size: 5_000_000,
    width: 1080,
    height: 1920,
    expiry: now + 60_000,
  }
  const token = signGuideMediaTicketWithSecret(ticketPayload, SECRET)
  assert.deepEqual(readGuideMediaTicketWithSecret(token, SECRET, { now }), ticketPayload)

  // Tampered MAC / wrong secret / expired
  const [payload, mac] = token.split('.')
  assert.throws(() => readGuideMediaTicketWithSecret(`${payload}.x${mac.slice(1)}`, SECRET, { now }))
  assert.throws(() => readGuideMediaTicketWithSecret(token, 'other-secret', { now }))
  assert.throws(() => readGuideMediaTicketWithSecret(token, SECRET, { now: now + 60_001 }))
  assert.deepEqual(readGuideMediaTicketWithSecret(token, SECRET, { now: now + 60_001, allowExpired: true }), ticketPayload)

  // Reject a product photo ticket signed under the `upload:` domain
  const photoPayload = Buffer.from(JSON.stringify(ticketPayload)).toString('base64url')
  const photoToken = `${photoPayload}.${signature(SECRET, `upload:${photoPayload}`)}`
  assert.throws(() => readGuideMediaTicketWithSecret(photoToken, SECRET, { now }))
})

test('resolveFaqEntriesMediaWithSecret verifies storage objects, row ownership, and legacy drafts', async () => {
  const now = 1_800_000_000_000
  const existingItem = {
    id: UUID_1,
    kind: 'image',
    path: `guide/${UUID_1}.webp`,
    mime: 'image/webp',
    size: 200_000,
    caption: 'Foto lama',
    width: 800,
    height: 1000,
  }
  const newTicket = signGuideMediaTicketWithSecret({
    id: UUID_2,
    path: `guide/${UUID_2}.mp4`,
    kind: 'video',
    mime: 'video/mp4',
    size: 4_000_000,
    width: 720,
    height: 1280,
    expiry: now + 60_000,
  }, SECRET)

  const savedRows = new Map([
    [ROW_1, { id: ROW_1, title: 'How To Order', body: 'Step 1', sort: 1024, media: [existingItem] }],
    [ROW_2, { id: ROW_2, title: 'Packaging', body: 'Box', sort: 2048, media: [] }],
  ])

  const objects = new Map([
    [`guide/${UUID_2}.mp4`, { contentType: 'video/mp4', size: 4_000_000 }],
  ])
  const mockDb = {
    storage: {
      from: (bucket) => ({
        info: async (path) => {
          assert.equal(bucket, 'guide-media')
          const found = objects.get(path)
          return found ? { data: found, error: null } : { data: null, error: new Error('not found') }
        },
      }),
    },
  }

  // 1. Legacy draft lacking `media` preserves published attachments
  const legacyResolved = await resolveFaqEntriesMediaWithSecret(
    [{ id: ROW_1, title: 'How To Order', body: 'Updated text' }],
    savedRows,
    mockDb,
    SECRET,
    now
  )
  assert.deepEqual(legacyResolved[0].media, [existingItem])

  // 2. Claiming matching existing path + new verified ticket succeeds
  const resolved = await resolveFaqEntriesMediaWithSecret(
    [{
      id: ROW_1,
      title: 'How To Order',
      body: 'Step 1',
      media: [
        { id: UUID_2, ticket: newTicket, path: null, caption: 'Video tutorial' },
        { id: UUID_1, ticket: null, path: existingItem.path, caption: 'Foto diperbarui' },
      ],
    }],
    savedRows,
    mockDb,
    SECRET,
    now
  )
  assert.equal(resolved[0].media.length, 2)
  assert.equal(resolved[0].media[0].path, `guide/${UUID_2}.mp4`)
  assert.equal(resolved[0].media[0].caption, 'Video tutorial')
  assert.equal(resolved[0].media[1].caption, 'Foto diperbarui')

  // 3. Rejects claiming an existing path belonging to a different FAQ row
  await assert.rejects(() => resolveFaqEntriesMediaWithSecret(
    [{ id: ROW_2, title: 'Packaging', body: 'Box', media: [{ id: UUID_1, ticket: null, path: existingItem.path, caption: '' }] }],
    savedRows,
    mockDb,
    SECRET,
    now
  ))

  // 4. Rejects if uploaded object metadata in storage mismatches ticket size or MIME
  objects.set(`guide/${UUID_2}.mp4`, { contentType: 'video/mp4', size: 9_999_999 })
  await assert.rejects(() => resolveFaqEntriesMediaWithSecret(
    [{ id: ROW_1, title: 'How To Order', body: 'Step 1', media: [{ id: UUID_2, ticket: newTicket, path: null, caption: '' }] }],
    savedRows,
    mockDb,
    SECRET,
    now
  ))
})

test('discard cleanup removes verified staged tickets and never deletes published files', () => {
  const now = 1_800_000_000_000
  const stagedTicket = signGuideMediaTicketWithSecret({
    id: UUID_2,
    path: `guide/${UUID_2}.webm`,
    kind: 'video',
    mime: 'video/webm',
    size: 2_000_000,
    width: null,
    height: null,
    expiry: now - 1000, // expired staged draft should still clean up safely
  }, SECRET)
  const publishedCollisionTicket = signGuideMediaTicketWithSecret({
    id: UUID_1,
    path: `guide/${UUID_1}.webp`,
    kind: 'image',
    mime: 'image/webp',
    size: 100_000,
    width: 600,
    height: 800,
    expiry: now + 60_000,
  }, SECRET)

  const paths = collectUnclaimedStagedGuidePaths({
    draftFaq: [{
      id: ROW_1,
      title: 'How To Order',
      body: 'Step 1',
      media: [
        { id: UUID_1, path: `guide/${UUID_1}.webp`, caption: '' },
        { id: UUID_1, ticket: publishedCollisionTicket, caption: '' },
        { id: UUID_2, ticket: stagedTicket, caption: '' },
        { id: UUID_2, ticket: 'invalid.ticket', caption: '' },
      ],
    }],
    publishedRows: [{
      media: [{
        id: UUID_1,
        kind: 'image',
        path: `guide/${UUID_1}.webp`,
        mime: 'image/webp',
        size: 100_000,
        caption: '',
        width: 600,
        height: 800,
      }],
    }],
    secret: SECRET,
  })

  assert.deepEqual(paths, [`guide/${UUID_2}.webm`])
  assert.deepEqual(serializeDraftGuideMediaItem({ id: UUID_2, ticket: stagedTicket, caption: 'Step 1' }), {
    id: UUID_2,
    ticket: stagedTicket,
    caption: 'Step 1',
  })
})
