import { useState } from "react";
import prompts from "./room-prompts.json";

export function RoomPrompts() {
  const [selected, setSelected] = useState(prompts[0].id);
  const [feedback, setFeedback] = useState("");
  const prompt = prompts.find(item => item.id === selected)!;

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt.prompt);
      setFeedback("Prompt copied.");
    } catch {
      setFeedback("Could not copy. Select the prompt text and press Ctrl+C.");
    }
  }

  return <section className="room-prompts" aria-labelledby="room-prompts-heading">
    <h2 id="room-prompts-heading">Room prompts</h2>
    <p className="muted">Choose from nine room and frame prompts, then copy the text to your image generator.</p>
    <div className="prompt-category"><label htmlFor="room-prompt-category">Room or frame</label>
      <select id="room-prompt-category" value={selected} onChange={event => { setSelected(event.target.value); setFeedback(""); }}>
        {prompts.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
    </div>
    <div className="prompt-preview"><label htmlFor="room-prompt-text">Prompt text</label>
      <textarea id="room-prompt-text" key={selected} readOnly value={prompt.prompt} rows={9}
        onFocus={event => event.currentTarget.select()} />
    </div>
    {selected === "9" && <p className="muted">Future multi-plane template: calibrate each wall separately. Current single-plane layouts cannot span both walls.</p>}
    <div className="prompt-actions">
      <button onClick={() => void copy()}>Copy prompt</button>
      <span role="status">{feedback}</span>
    </div>
    <p className="muted">Generate a background once, then import and calibrate it before placing your original artwork.</p>
  </section>;
}
