import { useEffect, useState } from 'react'
import { sharePhotoWithPrompt } from '../../share/roomPreview.js'
import { cx } from '../../ui/cx.js'
import styles from './RoomPreview.module.css'

const copyText = (text) => navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false)

// What to tell the user after trying to send the photo and prompt.
function sendStatus(result, copied) {
  if (result === 'shared') return copied ? 'Sent. The prompt is also copied, so paste it if the app only received the photo.' : 'Sent.'
  if (result === 'unsupported') return copied
    ? 'This phone cannot share photos to apps from here. The prompt is copied: open your AI tool, paste it and attach your photo.'
    : 'This phone cannot share photos to apps from here. Open your AI tool, attach your photo and paste the prompt below.'
  return null
}

// Colour drench or not: one choice for the prompt.
function DrenchChoice({ drench, setDrench, mainName }) {
  return (
    <fieldset className={styles.drench}>
      <legend>Paint the room</legend>
      <label><input type="radio" name="drench" checked={!drench} onChange={() => setDrench(false)} />
        <span><strong>Walls only.</strong> The ceiling stays as it is; woodwork as in the scheme.</span></label>
      <label><input type="radio" name="drench" checked={drench} onChange={() => setDrench(true)} />
        <span><strong>Colour drench.</strong> Walls, ceiling, woodwork and internal doors all in {mainName}.</span></label>
    </fieldset>
  )
}

// Take a photo of the room and send it, with a prompt listing the scheme's paints,
// to the user's AI tool to get an idea of how the room would look.
// promptFor(drench) builds the prompt; mainName is the main wall colour.
export function RoomPreview({ promptFor, mainName }) {
  const [drench, setDrench] = useState(false)
  const prompt = promptFor(drench)
  const [photo, setPhoto] = useState(null) // { file, url }
  const [status, setStatus] = useState('')
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])
  const choose = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhoto({ file, url: URL.createObjectURL(file) })
    setStatus('')
  }
  const send = async () => {
    const copied = await copyText(prompt)
    const message = sendStatus(await sharePhotoWithPrompt(photo.file, prompt), copied)
    if (message) setStatus(message)
  }
  return (
    <section className={styles.preview} aria-labelledby="room-preview-heading">
      <h2 id="room-preview-heading">See it in your room</h2>
      <p>Take a photo of your room and send it to your AI tool with a ready-made prompt listing these paints. It will show roughly how the walls could look.</p>
      <DrenchChoice drench={drench} setDrench={setDrench} mainName={mainName} />
      <label className={cx('next-button', styles.photo)}>
        <input type="file" accept="image/*" capture="environment" onChange={choose} />
        {photo ? 'Retake photo' : 'Take or choose a photo'}
      </label>
      {photo && <>
        <img className={styles.thumb} src={photo.url} alt="Your room photo" />
        <button className="next-button" onClick={send}>Send to my AI tool</button>
        {status && <p className={styles.status} role="status">{status}</p>}
      </>}
      <details className={styles.prompt}><summary>See the prompt</summary><pre>{prompt}</pre></details>
      <p className="screen-note">Your photo only leaves your phone when you send it, and goes to the app you choose. AI images are a rough idea, not an exact colour match.</p>
    </section>
  )
}
