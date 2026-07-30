import { useState } from 'react';
import type { Save } from '../engine/storage';
import { TITLE_TAGLINE } from '../content/narrator';

interface Props {
  save: Save | null;
  onStart: (name: string) => void;
  onContinue: () => void;
  onReset: () => void;
}

export function TitleScreen({ save, onStart, onContinue, onReset }: Props) {
  const [name, setName] = useState('');

  return (
    <div className="title-screen">
      <img
        src="/img/title-screen-bg.png"
        srcSet="/img/title-screen-bg.png 1x, /img/title-screen-bg@2x.png 2x"
        alt=""
        className="title-screen-bg"
        width={1280}
        height={800}
      />
      <img src="/img/parrot-idle@2x.png" alt="" className="title-parrot bob" width={230} />
      <img src="/img/boat-player@2x.png" alt="" className="title-boat bob" width={300} />

      <h1 className="title-logo tilt-l">
        <img
          src="/img/logo-wordmark.png"
          srcSet="/img/logo-wordmark.png 1x, /img/logo-wordmark@2x.png 2x"
          alt="Isle Multiply"
          width={640}
          height={213}
        />
      </h1>
      <p className="title-tag">{TITLE_TAGLINE}</p>

      {save ? (
        <div className="title-actions">
          <button className="btn-chunk" onClick={onContinue}>
            Set sail, Captain {save.playerName}!
          </button>
          <button className="btn-chunk btn-chunk--ghost title-reset" onClick={onReset}>
            New captain
          </button>
        </div>
      ) : (
        <form
          className="title-actions"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onStart(name.trim());
          }}
        >
          <label className="title-name-label" htmlFor="captain-name">
            What do we call you, Captain?
          </label>
          <input
            id="captain-name"
            className="title-name paper-card"
            value={name}
            maxLength={14}
            autoComplete="off"
            placeholder="Your name"
            onChange={(e) => setName(e.target.value)}
          />
          <button className="btn-chunk" type="submit" disabled={!name.trim()}>
            Set sail!
          </button>
        </form>
      )}
    </div>
  );
}
