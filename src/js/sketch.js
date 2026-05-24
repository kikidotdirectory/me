// @ts-nocheck

// ============================================================================
// DISPLAY CONFIGURATION
// ============================================================================
const DISPLAY = {
	FPS: 0.5,
	BACKGROUND_TINT_MAX: 0.7,
};

// ============================================================================
// COLOR PALETTES
// ============================================================================
const COLOR_PALETTES = {
	dark: { canvas: "rgb(17, 17, 17)", stem: "rgb(250, 249, 246)" },
	light: { canvas: "rgb(250, 249, 246)", stem: "rgb(17, 17, 17)" },
};

const PETAL_COLORS = {
	yellow: "rgb(251, 194, 109)",
	orange: "rgb(245, 125, 98)",
	red: "rgb(225, 91, 100)",
};

// ============================================================================
// STEM CONFIGURATION (pure data only — p5-dependent parts live in createSketch)
// ============================================================================
const STEM = {
	WEIGHT: 8,
	ANGLE_RANGE: { min: -22.5, max: 22.5 },
	SEGMENTS: { mean: 2.5, stdDev: 3, min: 1, max: 10 },
};

// ============================================================================
// P5 INSTANCE FACTORY
// ============================================================================
function createSketch(container) {
	return (p) => {
		// stem length generators (need p.random)
		const stemLengths = {
			wild: () => p.random(75, 200),
		};

		// bulb renderers (need p5 drawing functions)
		const bulbVariants = {
			daisy: (position, petalColor) => {
				p.push();
				p.noStroke();
				p.translate(position.x, position.y);
				p.fill(0);
				p.circle(0, 0, 20);
				p.fill(petalColor);
				for (let i = 0; i < 10; i++) {
					p.ellipse(15, 20, 40, 40);
					p.rotate(60);
				}
				p.pop();
			},
		};

		// ============================================================================
		// RANDOM GENERATORS
		// ============================================================================
		const RandomGen = {
			flowerCount() {
				return p.floor(p.random(1, 5));
			},

			colorPalette() {
				return p.random(Object.keys(COLOR_PALETTES));
			},

			petalColor() {
				return p.color(p.random(Object.values(PETAL_COLORS)));
			},

			stemAngle() {
				return p.random(STEM.ANGLE_RANGE.min, STEM.ANGLE_RANGE.max);
			},

			segmentCount() {
				return p.floor(
					p.constrain(
						p.randomGaussian(STEM.SEGMENTS.mean, STEM.SEGMENTS.stdDev),
						STEM.SEGMENTS.min,
						STEM.SEGMENTS.max,
					),
				);
			},

			stemLengthType() {
				return p.random(Object.keys(stemLengths));
			},

			bulbType() {
				return p.random(Object.keys(bulbVariants));
			},
		};

		// ============================================================================
		// UTILITY FUNCTIONS
		// ============================================================================
		function getSecondPoint(origin, angle, length) {
			const dx = length * p.sin(angle);
			const dy = length * p.cos(angle);
			return {
				x: origin.x + dx,
				y: origin.y - dy,
			};
		}

		function reflectPoint(point, pivot) {
			return {
				x: pivot.x + (pivot.x - point.x),
				y: pivot.y + (pivot.y - point.y),
			};
		}

		function randomCanvasPoint() {
			return {
				x: p.random(0, p.width),
				y: p.random(0, p.height),
			};
		}

		// ============================================================================
		// STEM SEGMENT
		// ============================================================================
		class StemSegment {
			constructor(a1, c1, c2, a2) {
				this.a1 = a1;
				this.c1 = c1;
				this.c2 = c2;
				this.a2 = a2;
			}

			toArray() {
				return [
					this.a1.x,
					this.a1.y,
					this.c1.x,
					this.c1.y,
					this.c2.x,
					this.c2.y,
					this.a2.x,
					this.a2.y,
				];
			}

			pointAt(t) {
				return {
					x: p.bezierPoint(this.a1.x, this.c1.x, this.c2.x, this.a2.x, t),
					y: p.bezierPoint(this.a1.y, this.c1.y, this.c2.y, this.a2.y, t),
				};
			}
		}

		// ============================================================================
		// FLOWER
		// ============================================================================
		class Flower {
			constructor({ startPosition, currentTint, colorPalette }) {
				this.colorPalette = colorPalette;
				this.petalColor = RandomGen.petalColor();
				this.currentTint = currentTint;

				this.numSegments = RandomGen.segmentCount();
				this.stemLengthType = RandomGen.stemLengthType();
				this.bulbType = RandomGen.bulbType();

				this.segments = [];
				this.generateSegments(startPosition);
			}

			generateSegments(startPosition) {
				const startAngle = RandomGen.stemAngle();
				const length = stemLengths[this.stemLengthType]();

				const a1 = startPosition;
				const c1 = getSecondPoint(a1, startAngle, length);
				const a2 = randomCanvasPoint();
				const c2 = randomCanvasPoint();

				this.segments.push(new StemSegment(a1, c1, c2, a2));

				for (let i = 1; i < this.numSegments; i++) {
					this.addConnectedSegment(this.segments[i - 1]);
				}
			}

			addConnectedSegment(prevSegment) {
				const a1 = prevSegment.a2;
				const c1 = reflectPoint(prevSegment.c2, a1);
				const a2 = randomCanvasPoint();
				const c2 = randomCanvasPoint();

				this.segments.push(new StemSegment(a1, c1, c2, a2));
			}

			getStemColor() {
				const palette = COLOR_PALETTES[this.colorPalette];
				return p.lerpColor(
					p.color(palette.stem),
					p.color(palette.canvas),
					this.currentTint,
				);
			}

			getPetalColor() {
				const palette = COLOR_PALETTES[this.colorPalette];
				return p.lerpColor(
					this.petalColor,
					p.color(palette.canvas),
					this.currentTint,
				);
			}

			drawStem() {
				p.strokeWeight(STEM.WEIGHT);
				p.stroke(this.getStemColor());
				p.noFill();

				for (const segment of this.segments) {
					p.bezier(...segment.toArray());
				}
			}

			drawBulb() {
				const endPoint = this.segments[this.segments.length - 1].a2;
				const petalColor = this.getPetalColor();

				bulbVariants[this.bulbType](endPoint, petalColor);
			}

			draw() {
				this.drawStem();
				this.drawBulb();
			}
		}

		// ============================================================================
		// POSTER GENERATION
		// ============================================================================
		function newPoster() {
			const numFlowers = RandomGen.flowerCount();
			const colorPalette = RandomGen.colorPalette();
			const bgColor = COLOR_PALETTES[colorPalette].canvas;

			p.background(bgColor);
			container.style.backgroundColor = bgColor;

			const flowers = [];
			for (let i = numFlowers - 1; i >= 0; i--) {
				const tint = numFlowers === 1
					? 0
					: p.map(i, 0, numFlowers - 1, 0, DISPLAY.BACKGROUND_TINT_MAX);

				const flower = new Flower({
					startPosition: { x: p.width / 2, y: p.height },
					currentTint: tint,
					colorPalette: colorPalette,
				});

				flower.draw();
				flowers.push(flower);
			}

			container._poster = { numFlowers, colorPalette, flowers, bgColor };
		}

		// ============================================================================
		// P5.JS LIFECYCLE
		// ============================================================================
		let resizeTimeout;

		p.setup = function() {
			p.createCanvas(container.offsetWidth, container.offsetHeight);
			p.angleMode(p.DEGREES);
			p.frameRate(DISPLAY.FPS);
			newPoster();
		};

		p.draw = function() {
			newPoster();
		};

		p.windowResized = function() {
			p.noLoop();
			clearTimeout(resizeTimeout);
			resizeTimeout = setTimeout(() => {
				p.resizeCanvas(container.offsetWidth, container.offsetHeight);
				newPoster();
				p.loop();
			}, 250);
		};
	};
}

// ============================================================================
// INITIALIZE ONE INSTANCE PER CONTAINER
// ============================================================================
document.querySelectorAll(".sketch-container").forEach((container) => {
	new p5(createSketch(container), container);
});
