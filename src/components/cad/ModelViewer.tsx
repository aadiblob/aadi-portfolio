"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { CadScene, OrbitLimits } from "./cadScene";
import { SegmentedControl } from "../SegmentedControl";
import styles from "./ModelViewer.module.css";

export type ViewerModel = {
  label: string;
  caption: string;
  src?: string;
  orbitLimits?: OrbitLimits;
};

type ViewerProps = {
  title: string;
  models: readonly [ViewerModel, ...ViewerModel[]];
  poster: string;
  posterAlt: string;
  autoLoad?: boolean;
  viewDirection?: readonly [number, number, number];
};

export function ModelViewer({ title, models, poster, posterAlt, autoLoad = false, viewDirection }: ViewerProps) {
  const [selection, setSelection] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const [touchActive, setTouchActive] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const activate = useCallback(() => setInteractive(true), []);
  const model = models[selection];

  useEffect(() => {
    const element = stage.current;
    if (!autoLoad || interactive || !element) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.2) activate();
    }, { threshold: 0.2 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [activate, autoLoad, interactive, selection]);

  return (
    <section aria-label={title}>
      <SegmentedControl
        className={styles.selector}
        label="CAD components"
        options={models.map(({ label }, value) => ({ value, label }))}
        value={selection}
        onChange={setSelection}
      />
      <Viewport
        key={model.label}
        model={model}
        interactive={interactive}
        onActivate={activate}
        stage={stage}
        touchActive={touchActive}
        onToggleTouch={() => setTouchActive((active) => !active)}
        poster={poster}
        posterAlt={posterAlt}
        viewDirection={viewDirection}
      />
    </section>
  );
}

type ViewportProps = Pick<ViewerProps, "poster" | "posterAlt" | "viewDirection"> & {
  model: ViewerModel;
  interactive: boolean;
  onActivate: () => void;
  stage: RefObject<HTMLDivElement | null>;
  touchActive: boolean;
  onToggleTouch: () => void;
};

function releasedOnButton(event: ReactPointerEvent<HTMLButtonElement>) {
  return event.isPrimary
    && event.button === 0
    && event.currentTarget.contains(document.elementFromPoint(event.clientX, event.clientY));
}

function isTouchClick(event: MouseEvent) {
  return event instanceof PointerEvent && event.pointerType === "touch";
}

function Viewport({
  model, interactive, onActivate, poster, posterAlt, viewDirection, stage, touchActive, onToggleTouch,
}: ViewportProps) {
  const canvasHost = useRef<HTMLDivElement>(null);
  const scene = useRef<CadScene | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const source = interactive ? model.src : undefined;
  const { orbitLimits } = model;
  const ready = Boolean(source) && status === "ready";
  const loading = Boolean(source) && status === "loading";

  useEffect(() => {
    const host = canvasHost.current;
    if (!source || !host) return;

    const controller = new AbortController();
    const { signal } = controller;

    function fail() {
      if (signal.aborted) return;
      controller.abort();
      scene.current?.dispose();
      scene.current = null;
      setStatus("failed");
    }

    async function mount(url: string, element: HTMLDivElement) {
      try {
        const { createCadScene } = await import("./cadScene");
        if (signal.aborted) return;
        const viewer = createCadScene(element, fail, viewDirection, orbitLimits);
        scene.current = viewer;
        await viewer.load(url, signal);
        if (!signal.aborted) setStatus("ready");
      } catch {
        fail();
      }
    }

    void mount(source, host);
    return () => {
      controller.abort();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [source, attempt, orbitLimits, viewDirection]);

  return (
    <figure className={styles.figure}>
      <div ref={stage} className={styles.stage} aria-busy={loading}>
        {!ready && (
          <Image
            src={poster}
            alt={posterAlt}
            className={styles.poster}
            fill
            unoptimized
            loading="lazy"
          />
        )}
        <div
          ref={canvasHost}
          className={styles.canvasHost}
          data-ready={ready}
          data-touch-active={touchActive}
          aria-hidden={!ready}
          inert={!ready}
        />
        {loading && (
          <span className={styles.loading} aria-hidden="true">
            <span className={styles.spinner} />
            Loading model
          </span>
        )}
        {ready && (
          <button
            className={styles.touchToggle}
            type="button"
            onPointerUp={(event) => {
              if (releasedOnButton(event)) onToggleTouch();
            }}
            onClick={(event) => {
              if (event.detail === 0) onToggleTouch();
            }}
          >
            {touchActive ? "Done" : "Interact in 3D"}
          </button>
        )}
        {ready && (
          <button
            className={styles.reset}
            type="button"
            onPointerUp={(event) => {
              // A browser can suppress the synthesized click after an orbit gesture.
              if (event.pointerType === "touch" && releasedOnButton(event)) scene.current?.reset();
            }}
            onClick={(event) => {
              if (!isTouchClick(event.nativeEvent)) scene.current?.reset();
            }}
          >
            Reset camera
          </button>
        )}
      </div>
      <figcaption className={styles.caption}>
        <span>{model.caption}</span>
        <span className={styles.status} role="status" aria-atomic="true">
          {ready && (
            <>
              <span className={styles.mouseHint}>Drag to orbit · Click to enable scroll zoom · Right-drag to pan</span>
              <span className={styles.touchHint}>
                {touchActive ? "Drag to orbit · Pinch to zoom · Two fingers to pan" : "Tap Interact in 3D to use touch controls"}
              </span>
            </>
          )}
          {loading && "Loading 3D CAD model"}
          {!model.src && "Full assembly render · 3D model unavailable"}
          {source && status === "failed" && "3D view unavailable · Full assembly render"}
          {model.src && !source && "Full assembly render"}
        </span>
        {model.src && !source && (
          <button className={styles.action} type="button" onClick={onActivate}>View 3D</button>
        )}
        {source && status === "failed" && (
          <button
            className={styles.action}
            type="button"
            onClick={() => {
              setStatus("loading");
              setAttempt((value) => value + 1);
            }}
          >
            Retry 3D
          </button>
        )}
      </figcaption>
    </figure>
  );
}
