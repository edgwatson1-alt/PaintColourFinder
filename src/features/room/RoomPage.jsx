import { useEffect, useRef, useState } from 'react'
import { KEEPING_KINDS, ROOM_QUESTIONS, ROOM_TYPES, isAnswered, keptItem, roomAnswerNotes, roomAnswers } from '../../domain/room.js'
import { addKept, answerRoom, changeMain, removeKept } from '../../domain/scheme/session.js'
import { Compass } from '../../ui/Compass.jsx'
import { ToggleButton } from '../../ui/ToggleButton.jsx'
import { cx } from '../../ui/cx.js'
import styles from './RoomPage.module.css'

// The colour the scheme is built around, or a prompt to choose one.
function LikedColour({ main, onChange }) {
  return (
    <div className={styles.liked}>
      {main
        ? <div className={styles.likedRow}>
          <span className="bezel" style={{ '--swatch': main.hex }} aria-hidden="true" />
          <div><small>Your colour</small><strong>{main.name}</strong><small>{main.brandName} {main.code}</small></div>
          <button className="pill" onClick={onChange}>Change colour</button>
        </div>
        : <div className={styles.card}>
          <h2>First, choose a colour you like</h2>
          <p className="tip">Everything else in your scheme is chosen to go with it.</p>
          <button className="next-button" onClick={onChange}>Choose a colour you like</button>
        </div>}
    </div>
  )
}

// The questions already answered, each with a Change button.
function AnsweredQuestions({ upTo, answers, notes, onChange }) {
  return (
    <ol className={styles.answers}>
      {ROOM_QUESTIONS.map((item, i) => i < upTo && <li key={item.key}>
        <span>
          <span className={styles.tick} aria-hidden="true">✓</span> {item.short}: <strong>{answers[item.key]}</strong>
          {notes[item.key] && <small className={styles.note}>{notes[item.key]}</small>}
        </span>
        <button className={styles.link} onClick={() => onChange(i)} aria-label={`Change ${item.short.toLowerCase()}`}>Change</button>
      </li>)}
    </ol>
  )
}

function KeepingPanel({ kept, onRemove, onAdd }) {
  return (
    <section className={styles.keeping} aria-labelledby="keeping-heading">
      <h3 id="keeping-heading">Things you're keeping</h3>
      <p>Add each item, then pick its closest colour.</p>
      <div className={styles.kept}>
        {kept.map((item, i) => <div key={i}>
          <span><i className="bezel" style={{ '--swatch': item.hex }} />{item.name}{item.matchName && <small> · {item.matchName}</small>}</span>
          <button className={styles.link} onClick={() => onRemove(i)} aria-label={`Remove ${item.name}`}>Remove</button>
        </div>)}
        {!kept.length && <p className="empty-small">Nothing kept yet.</p>}
      </div>
      <div className={styles.add} aria-label="Add something you're keeping">
        {KEEPING_KINDS.map(k => <button key={k.kind} className="pill" onClick={() => onAdd(k)}>Add {k.label.toLowerCase()}</button>)}
      </div>
    </section>
  )
}

// One question at a time. Answering moves straight on to the next.
function Question({ questionKey, headingProps, session, update, next, onAddKept }) {
  const { roomType, orientation, lightUnsure, hasKeeping, kept } = session
  const set = (answers) => update(answerRoom, answers)
  if (questionKey === 'type') return <>
    <h2 id="room-question" {...headingProps}>Which room is it?</h2>
    <div className={styles.choices} role="group" aria-label="Room type">
      {ROOM_TYPES.map(t => <ToggleButton key={t} on={roomType === t} onClick={() => { set({ roomType: t }); next() }}>{t}</ToggleButton>)}
    </div>
  </>
  if (questionKey === 'light') return <>
    <h2 id="room-question" {...headingProps}>Which way does the main window face?</h2>
    <p className="tip">Daylight changes how paint looks, so the scheme adjusts to suit it.</p>
    <Compass value={orientation} onChange={v => { set({ orientation: v || orientation, lightUnsure: false }); next() }} />
    <ToggleButton className={styles.notSure} on={lightUnsure && !orientation} onClick={() => { set({ orientation: '', lightUnsure: true }); next() }}>Not sure</ToggleButton>
  </>
  return <>
    <h2 id="room-question" {...headingProps}>Are you keeping anything in the room that the colours should suit?</h2>
    <p className="tip">For example a floor, sofa or window frames.</p>
    <div className={styles.yesNo} role="group" aria-labelledby="room-question">
      <ToggleButton on={hasKeeping === 'yes'} onClick={() => set({ hasKeeping: 'yes' })}>Yes</ToggleButton>
      <ToggleButton on={hasKeeping === 'no'} onClick={() => set({ hasKeeping: 'no' })}>No</ToggleButton>
    </div>
    {hasKeeping === 'yes' && <KeepingPanel kept={kept} onAdd={onAddKept} onRemove={i => update(removeKept, i)} />}
  </>
}

// Back, then the way on: Next once the question is answered, an obvious Skip until then,
// and See my scheme on the last question.
function QuestionNav({ question, answered, goTo, navigate }) {
  const last = question === ROOM_QUESTIONS.length - 1
  const back = question > 0
    ? <button className={styles.link} onClick={() => goTo(question - 1)}><span aria-hidden="true">← </span>Back</button>
    : <button className={styles.link} onClick={() => navigate('colour')}><span aria-hidden="true">← </span>Back to colours</button>
  let onward
  if (last) onward = <button className="next-button" onClick={() => navigate('scheme')}>See my scheme <span aria-hidden="true">→</span></button>
  else if (answered) onward = <button className="next-button" onClick={() => goTo(question + 1)}>Next: {ROOM_QUESTIONS[question + 1].short.toLowerCase()} <span aria-hidden="true">→</span></button>
  else onward = <button className={cx('pill', styles.skip)} onClick={() => goTo(question + 1)}>Skip this question</button>
  return <div className={styles.nav}>{back}{onward}</div>
}

// Step 2: questions about the room. pickColour(title, onPick) opens the colour picker.
export function RoomPage({ main, session, update, pickColour, navigate }) {
  const [question, setQuestion] = useState(0)
  // Moving between questions takes keyboard and screen-reader focus to the new question.
  const heading = useRef(null)
  const moved = useRef(false)
  const goTo = (i) => { moved.current = true; setQuestion(i) }
  useEffect(() => { if (moved.current) { moved.current = false; heading.current?.focus() } }, [question])

  const chooseLikedColour = () => pickColour('Choose a colour you like', paint => update(changeMain, paint.id))
  const chooseKeptColour = (kind) => pickColour(`Closest colour for your ${kind.label.toLowerCase()}`,
    paint => update(addKept, keptItem(kind, paint)))

  return (
    <section className={styles.wizard}>
      <p className="eyebrow">Step 2</p><h1>Your room</h1>
      <LikedColour main={main} onChange={chooseLikedColour} />
      {main && <>
        <AnsweredQuestions upTo={question} answers={roomAnswers(session)} notes={roomAnswerNotes(session)} onChange={goTo} />
        <section className={styles.card} aria-labelledby="room-question">
          <p className={styles.count}>Question {question + 1} of {ROOM_QUESTIONS.length}</p>
          <div className={styles.progress} aria-hidden="true">{ROOM_QUESTIONS.map((item, i) => <i key={item.key} className={i <= question ? styles.on : undefined} />)}</div>
          <Question questionKey={ROOM_QUESTIONS[question].key} headingProps={{ ref: heading, tabIndex: -1 }}
            session={session} update={update} next={() => goTo(question + 1)} onAddKept={chooseKeptColour} />
          <QuestionNav question={question} answered={isAnswered(ROOM_QUESTIONS[question].key, session)} goTo={goTo} navigate={navigate} />
        </section>
      </>}
    </section>
  )
}
