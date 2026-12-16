import { Component, type ErrorInfo, type ReactNode } from 'react';
import { safeWarn } from '@almamesh/shared-types';
import { isSoftwareRenderer } from './forcefield/softwareRenderer';

/**
 * The 3D force field is decoration over the 2D chart. Some browsers cannot
 * create a WebGL context: no GPU, a blocklisted driver, WebGL turned off, or
 * headless Firefox on Linux, where it fails now and then. three.js then throws
 * during render, and before this gate that error reached the route boundary and
 * replaced the whole dashboard, chart included, with "Something went wrong".
 *
 * A context existing is not enough. With no usable GPU the browser hands back
 * a software rasterizer (SwiftShader in Chromium, llvmpipe in Mesa, Microsoft
 * Basic Render Driver on Windows) and the animated scene costs most of a
 * second per frame on the main thread (measured: ~8 s to leave the dashboard).
 * That is why this asks BEFORE mounting: a software renderer is as unavailable
 * as no context at all, and the 2D chart / landing gradient is the fallback.
 */

/**
 * The browser gates run headless Chromium with no GPU (SwiftShader) and must
 * still exercise the 3D scene; a test script sets this global before load.
 * Nothing in the app sets it, so a real visitor with no GPU never mounts the
 * scene while the virtual displays stay useful.
 */
function browserTestsForceWebGl(): boolean {
  return (
    (globalThis as { __ALMAMESH_FORCE_WEBGL__?: unknown }).__ALMAMESH_FORCE_WEBGL__ === true
  );
}

/** Ask for a throwaway WebGL context; release it straight away. */
export function supportsWebGl(
  createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
): boolean {
  try {
    const canvas = createCanvas();
    const context = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (context === null) return false;
    const software = isSoftwareRenderer(context);
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return !software || browserTestsForceWebGl();
  } catch {
    // A browser that throws here cannot draw the scene either.
    return false;
  }
}

interface WebGlGateProps {
  /** Whether a WebGL context could be created (see supportsWebGl). */
  readonly available: boolean;
  /** Shown instead of the scene when WebGL is missing or the scene throws. */
  readonly fallback: ReactNode;
  readonly children: ReactNode;
}

interface WebGlGateState {
  readonly failed: boolean;
}

export class WebGlGate extends Component<WebGlGateProps, WebGlGateState> {
  public override state: WebGlGateState = { failed: false };

  public static getDerivedStateFromError(): WebGlGateState {
    return { failed: true };
  }

  public override componentDidCatch(error: Error, _info: ErrorInfo): void {
    safeWarn('render.webgl_unavailable', error);
  }

  public override render(): ReactNode {
    const { available, fallback, children } = this.props;
    return available && !this.state.failed ? children : fallback;
  }
}
