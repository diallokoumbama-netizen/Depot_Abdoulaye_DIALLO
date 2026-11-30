import { AfterViewInit, Component, ElementRef, inject, OnDestroy, viewChild } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { barHeights, waveformPoints } from '../../shared/utils/visualizer-draw';

const WIDTH = 600;
const HEIGHT = 120;
const BAR_COUNT = 48;
const BACKGROUND = '#0b1220';
const WAVE_COLOR = '#38bdf8';
const BAR_COLOR = '#4ade80';

@Component({
  selector: 'app-visualizer',
  templateUrl: './visualizer.html',
  styleUrl: './visualizer.css',
})
export class VisualizerComponent implements AfterViewInit, OnDestroy {
  private readonly engine = inject(AudioEngineService);
  private readonly waveCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('wave');
  private readonly spectrumCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('spectrum');
  private readonly shaderCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('shader');

  readonly width = WIDTH;
  readonly height = HEIGHT;

  private waveContext: CanvasRenderingContext2D | null = null;
  private spectrumContext: CanvasRenderingContext2D | null = null;
  private frameId = 0;
  private gl: WebGLRenderingContext | null = null;
  private shaderProgram: WebGLProgram | null = null;
  private positionBuffer: WebGLBuffer | null = null;
  private timeLocation: WebGLUniformLocation | null = null;
  private audioLocation: WebGLUniformLocation | null = null;
  private bassLocation: WebGLUniformLocation | null = null;
  private resolutionLocation: WebGLUniformLocation | null = null;

  ngAfterViewInit(): void {
    this.waveContext = this.waveCanvas().nativeElement.getContext('2d');
    this.spectrumContext = this.spectrumCanvas().nativeElement.getContext('2d');
    if (!this.waveContext || !this.spectrumContext) return;
    this.initShader();
    this.frameId = requestAnimationFrame(this.frame);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frameId);
  }

  /** Boucle d'animation : redessine à chaque rafraîchissement de l'écran (~60 fois par seconde). */
  private readonly frame = (): void => {
    this.drawWaveform(this.waveContext!);
    this.drawSpectrum(this.spectrumContext!);
    this.drawShader();
    this.frameId = requestAnimationFrame(this.frame);
  };

  private initShader(): void {
    const canvas = this.shaderCanvas().nativeElement;
    this.gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!this.gl) return;
    const vertex = this.compileShader(this.gl.VERTEX_SHADER, `attribute vec2 aPosition; void main(){gl_Position=vec4(aPosition,0.0,1.0);}`);
    const fragment = this.compileShader(this.gl.FRAGMENT_SHADER, `precision highp float; uniform float uTime; uniform float uAudio; uniform float uBass; uniform vec2 uResolution; void main(){ vec2 uv=gl_FragCoord.xy/uResolution; vec2 p=uv*2.0-1.0; p.x*=uResolution.x/uResolution.y; float r=length(p); float wave=sin(5.0*r-uTime*1.6+uBass*8.0)*0.5+0.5; float pulse=exp(-3.0*abs(r-(0.26+uBass*0.45))); vec3 color=vec3(0.03,0.06,0.13)+vec3(0.05,0.55,0.72)*wave*(0.35+uAudio*1.8)+vec3(0.35,0.12,0.55)*pulse*(0.2+uAudio*2.2); gl_FragColor=vec4(color*(1.0-smoothstep(0.72,1.35,r)),0.9);}`);
    if (!vertex || !fragment) return;
    this.shaderProgram = this.gl.createProgram();
    this.gl.attachShader(this.shaderProgram, vertex); this.gl.attachShader(this.shaderProgram, fragment); this.gl.linkProgram(this.shaderProgram);
    if (!this.gl.getProgramParameter(this.shaderProgram, this.gl.LINK_STATUS)) { this.shaderProgram = null; return; }
    this.positionBuffer = this.gl.createBuffer(); this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer); this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), this.gl.STATIC_DRAW);
    this.timeLocation = this.gl.getUniformLocation(this.shaderProgram, 'uTime'); this.audioLocation = this.gl.getUniformLocation(this.shaderProgram, 'uAudio'); this.bassLocation = this.gl.getUniformLocation(this.shaderProgram, 'uBass'); this.resolutionLocation = this.gl.getUniformLocation(this.shaderProgram, 'uResolution');
  }

  private compileShader(type: number, source: string): WebGLShader | null {
    const shader = this.gl!.createShader(type); if (!shader) return null; this.gl!.shaderSource(shader, source); this.gl!.compileShader(shader); return this.gl!.getShaderParameter(shader, this.gl!.COMPILE_STATUS) ? shader : null;
  }

  private drawShader(): void {
    if (!this.gl || !this.shaderProgram || !this.positionBuffer) return;
    const canvas = this.shaderCanvas().nativeElement; const width = Math.max(1, canvas.clientWidth); const height = Math.max(1, canvas.clientHeight); const ratio = window.devicePixelRatio || 1; canvas.width = width * ratio; canvas.height = height * ratio;
    this.gl.viewport(0, 0, canvas.width, canvas.height); this.gl.useProgram(this.shaderProgram); this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer); const position = this.gl.getAttribLocation(this.shaderProgram, 'aPosition'); this.gl.enableVertexAttribArray(position); this.gl.vertexAttribPointer(position, 2, this.gl.FLOAT, false, 0, 0);
    const frequencies = this.engine.getFrequencies(); let bass = 0; const count = Math.min(24, frequencies.length); for (let i = 0; i < count; i++) bass += frequencies[i] / 255; bass = count ? bass / count : 0; const levels = this.engine.getLevels(); const audio = Math.min(1, (levels.left + levels.right) / 2);
    this.gl.uniform1f(this.timeLocation, performance.now() / 1000); this.gl.uniform1f(this.audioLocation, audio); this.gl.uniform1f(this.bassLocation, bass); this.gl.uniform2f(this.resolutionLocation, canvas.width, canvas.height); this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
  }

  private drawWaveform(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const points = waveformPoints(this.engine.getWaveform(), WIDTH, HEIGHT);
    if (points.length === 0) return;

    ctx.beginPath();
    points.forEach((point, index) =>
      index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y),
    );
    ctx.strokeStyle = WAVE_COLOR;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private drawSpectrum(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const heights = barHeights(this.engine.getFrequencies(), BAR_COUNT, HEIGHT);
    const slot = WIDTH / BAR_COUNT;
    ctx.fillStyle = BAR_COLOR;
    heights.forEach((barHeight, index) => {
      ctx.fillRect(index * slot + 1, HEIGHT - barHeight, slot - 2, barHeight);
    });
  }
}
