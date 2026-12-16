/**
 * WebGlGate: the 3D force field is decoration. A browser that cannot create a
 * WebGL context (no GPU, a blocklisted driver, headless Linux Firefox) used to
 * throw inside three.js and take the whole dashboard, chart included, down to
 * the "Something went wrong" card. A browser that hands back a SOFTWARE
 * rasterizer (SwiftShader / llvmpipe) gets the same treatment before mounting.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { supportsWebGl, WebGlGate } from '../WebGlGate';

const RENDERER = 0x1f01;
const UNMASKED_RENDERER_WEBGL = 0x9246;
const HARDWARE_RENDERER =
  'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)';
const SOFTWARE_RENDERER =
  'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';

function Boom(): never {
  throw new Error('THREE.WebGLRenderer: A WebGL context could not be created.');
}

function canvasFactory(context: unknown): () => HTMLCanvasElement {
  return () => ({ getContext: () => context }) as unknown as HTMLCanvasElement;
}

/** A WebGL context stub: `renderer` as the unmasked name, `loseContext` released. */
function webGlContext(renderer: string, loseContext: () => void): unknown {
  return {
    RENDERER,
    getExtension: (name: string) =>
      name === 'WEBGL_debug_renderer_info'
        ? { UNMASKED_RENDERER_WEBGL }
        : name === 'WEBGL_lose_context'
          ? { loseContext }
          : null,
    getParameter: (parameter: number) =>
      parameter === UNMASKED_RENDERER_WEBGL ? renderer : 'WebKit WebGL',
  };
}

afterEach(() => vi.restoreAllMocks());

describe('supportsWebGl', () => {
  it('is false when the browser returns no WebGL context', () => {
    expect(supportsWebGl(canvasFactory(null))).toBe(false);
  });

  it('is true when a hardware context exists, and releases it', () => {
    const loseContext = vi.fn();
    expect(
      supportsWebGl(canvasFactory(webGlContext(HARDWARE_RENDERER, loseContext))),
    ).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it('is false for a software rasterizer, and releases the probe context', () => {
    const loseContext = vi.fn();
    expect(
      supportsWebGl(canvasFactory(webGlContext(SOFTWARE_RENDERER, loseContext))),
    ).toBe(false);
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it('lets the headless browser gates force the scene on a software renderer', () => {
    const scope = globalThis as { __ALMAMESH_FORCE_WEBGL__?: unknown };
    scope.__ALMAMESH_FORCE_WEBGL__ = true;
    try {
      const loseContext = vi.fn();
      expect(
        supportsWebGl(canvasFactory(webGlContext(SOFTWARE_RENDERER, loseContext))),
      ).toBe(true);
      expect(loseContext).toHaveBeenCalledOnce();
    } finally {
      delete scope.__ALMAMESH_FORCE_WEBGL__;
    }
  });

  it('is false when asking for a context throws', () => {
    const throwing = () =>
      ({
        getContext: () => {
          throw new Error('blocked');
        },
      }) as unknown as HTMLCanvasElement;
    expect(supportsWebGl(throwing)).toBe(false);
  });
});

describe('WebGlGate', () => {
  it('shows the fallback instead of the scene when WebGL is unavailable', () => {
    render(
      <WebGlGate available={false} fallback={<p>no 3D here</p>}>
        <p>scene</p>
      </WebGlGate>,
    );
    expect(screen.getByText('no 3D here')).toBeTruthy();
    expect(screen.queryByText('scene')).toBeNull();
  });

  it('keeps the page when the scene throws, showing the fallback in its place', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <div>
        <p>the chart</p>
        <WebGlGate available fallback={<p>no 3D here</p>}>
          <Boom />
        </WebGlGate>
      </div>,
    );
    expect(screen.getByText('the chart')).toBeTruthy();
    expect(screen.getByText('no 3D here')).toBeTruthy();
  });

  it('renders the scene when WebGL works', () => {
    render(
      <WebGlGate available fallback={<p>no 3D here</p>}>
        <p>scene</p>
      </WebGlGate>,
    );
    expect(screen.getByText('scene')).toBeTruthy();
  });
});
