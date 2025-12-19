"use client";

import { useEffect, useRef, useState, useCallback } from "react";

type GameState = "menu" | "playing" | "paused" | "gameOver";

interface Paddle {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

interface Ball {
  x: number;
  y: number;
  radius: number;
  velocityX: number;
  velocityY: number;
  speed: number;
}

const PongGame = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const touchX = useRef<number | null>(null);

  const [gameState, setGameState] = useState<GameState>("menu");
  const [score, setScore] = useState({ player: 0, ai: 0 });
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const paddleWidth = 80;
  const paddleHeight = 15;
  const paddleSpeed = 8;
  const ballRadius = 10;
  const ballSpeed = 6;

  const playerPaddle = useRef<Paddle>({
    x: 0,
    y: 0,
    width: paddleWidth,
    height: paddleHeight,
    speed: paddleSpeed,
  });

  const aiPaddle = useRef<Paddle>({
    x: 0,
    y: 0,
    width: paddleWidth,
    height: paddleHeight,
    speed: paddleSpeed * 0.85,
  });

  const ball = useRef<Ball>({
    x: 0,
    y: 0,
    radius: ballRadius,
    velocityX: 0,
    velocityY: 0,
    speed: ballSpeed,
  });

  const resizeCanvas = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const maxWidth = window.innerWidth;
    const maxHeight = window.innerHeight;

    // Set canvas size for mobile
    const width = Math.min(maxWidth, 500);
    const height = Math.min(maxHeight * 0.9, 700);

    canvas.width = width;
    canvas.height = height;

    setCanvasSize({ width, height });

    // Reset positions
    playerPaddle.current.x = (width - paddleWidth) / 2;
    playerPaddle.current.y = height - paddleHeight - 20;

    aiPaddle.current.x = (width - paddleWidth) / 2;
    aiPaddle.current.y = 20;

    ball.current.x = width / 2;
    ball.current.y = height / 2;
  }, []);

  const resetBall = useCallback((direction: 1 | -1 = 1) => {
    if (!canvasRef.current) return;

    ball.current.x = canvasRef.current.width / 2;
    ball.current.y = canvasRef.current.height / 2;
    ball.current.velocityX = (Math.random() * 2 - 1) * ballSpeed * 0.5;
    ball.current.velocityY = direction * ballSpeed;
  }, [ballSpeed]);

  const updateAiPaddle = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const paddle = aiPaddle.current;
    const ballObj = ball.current;

    // Simple AI: move towards ball
    const paddleCenter = paddle.x + paddle.width / 2;
    const ballCenter = ballObj.x;

    if (ballCenter < paddleCenter - 5) {
      paddle.x -= paddle.speed;
    } else if (ballCenter > paddleCenter + 5) {
      paddle.x += paddle.speed;
    }

    // Keep paddle within bounds
    paddle.x = Math.max(0, Math.min(canvas.width - paddle.width, paddle.x));
  }, []);

  const checkCollision = useCallback(() => {
    const ballObj = ball.current;
    const player = playerPaddle.current;
    const ai = aiPaddle.current;

    // Ball boundaries
    if (ballObj.x - ballObj.radius <= 0 || ballObj.x + ballObj.radius >= canvasSize.width) {
      ballObj.velocityX = -ballObj.velocityX;
      ballObj.x = Math.max(ballObj.radius, Math.min(canvasSize.width - ballObj.radius, ballObj.x));
    }

    // Player paddle collision
    if (
      ballObj.y + ballObj.radius >= player.y &&
      ballObj.y - ballObj.radius <= player.y + player.height &&
      ballObj.x + ballObj.radius >= player.x &&
      ballObj.x - ballObj.radius <= player.x + player.width &&
      ballObj.velocityY > 0
    ) {
      const hitPos = (ballObj.x - (player.x + player.width / 2)) / (player.width / 2);
      ballObj.velocityX = hitPos * ballSpeed;
      ballObj.velocityY = -Math.abs(ballObj.velocityY);
      ballObj.y = player.y - ballObj.radius;
    }

    // AI paddle collision
    if (
      ballObj.y - ballObj.radius <= ai.y + ai.height &&
      ballObj.y + ballObj.radius >= ai.y &&
      ballObj.x + ballObj.radius >= ai.x &&
      ballObj.x - ballObj.radius <= ai.x + ai.width &&
      ballObj.velocityY < 0
    ) {
      const hitPos = (ballObj.x - (ai.x + ai.width / 2)) / (ai.width / 2);
      ballObj.velocityX = hitPos * ballSpeed;
      ballObj.velocityY = Math.abs(ballObj.velocityY);
      ballObj.y = ai.y + ai.height + ballObj.radius;
    }

    // Scoring
    if (ballObj.y - ballObj.radius <= 0) {
      setScore((prev) => ({ ...prev, player: prev.player + 1 }));
      resetBall(1);
    } else if (ballObj.y + ballObj.radius >= canvasSize.height) {
      setScore((prev) => ({ ...prev, ai: prev.ai + 1 }));
      resetBall(-1);
    }
  }, [canvasSize, ballSpeed, resetBall]);

  const update = useCallback(() => {
    if (gameState !== "playing" || !canvasRef.current) return;

    const ballObj = ball.current;

    // Update ball position
    ballObj.x += ballObj.velocityX;
    ballObj.y += ballObj.velocityY;

    // Update AI paddle
    updateAiPaddle();

    // Check collisions
    checkCollision();

    // Update player paddle based on touch
    if (touchX.current !== null && canvasRef.current) {
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const relativeX = touchX.current - rect.left;
      const newX = relativeX - playerPaddle.current.width / 2;
      playerPaddle.current.x = Math.max(
        0,
        Math.min(canvasSize.width - playerPaddle.current.width, newX)
      );
    }
  }, [gameState, canvasSize.width, updateAiPaddle, checkCollision]);

  const draw = useCallback(() => {
    if (!canvasRef.current) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    // Draw center line
    ctx.strokeStyle = "#16213e";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, canvasSize.height / 2);
    ctx.lineTo(canvasSize.width, canvasSize.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw paddles
    ctx.fillStyle = "#0f3460";
    ctx.fillRect(
      playerPaddle.current.x,
      playerPaddle.current.y,
      playerPaddle.current.width,
      playerPaddle.current.height
    );

    ctx.fillRect(
      aiPaddle.current.x,
      aiPaddle.current.y,
      aiPaddle.current.width,
      aiPaddle.current.height
    );

    // Draw ball
    ctx.fillStyle = "#e94560";
    ctx.beginPath();
    ctx.arc(ball.current.x, ball.current.y, ball.current.radius, 0, Math.PI * 2);
    ctx.fill();

    // Draw scores
    ctx.fillStyle = "#ffffff";
    ctx.font = "32px Arial";
    ctx.textAlign = "center";
    ctx.fillText(`${score.player}`, canvasSize.width / 2 - 40, canvasSize.height / 2 - 30);
    ctx.fillText(`${score.ai}`, canvasSize.width / 2 + 40, canvasSize.height / 2 + 50);
  }, [canvasSize, score]);

  const gameLoop = useCallback(() => {
    update();
    draw();
    animationFrameRef.current = requestAnimationFrame(gameLoop);
  }, [update, draw]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [resizeCanvas]);

  useEffect(() => {
    if (gameState === "playing") {
      resetBall(1);
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (gameState === "menu" && canvasRef.current) {
        draw();
      }
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameState, gameLoop, draw, resetBall]);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    e.preventDefault();
    if (gameState !== "playing") return;

    const touch = e.touches[0];
    touchX.current = touch.clientX;
  }, [gameState]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    e.preventDefault();
    if (gameState !== "playing") return;

    const touch = e.touches[0];
    touchX.current = touch.clientX;
  }, [gameState]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    e.preventDefault();
    touchX.current = null;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    canvas.addEventListener("touchend", handleTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchend", handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  const handleStartGame = useCallback(() => {
    setScore({ player: 0, ai: 0 });
    setGameState("playing");
    resetBall(1);
  }, [resetBall]);

  const handlePauseGame = useCallback(() => {
    setGameState((prev) => (prev === "playing" ? "paused" : "playing"));
  }, []);

  const handleBackToMenu = useCallback(() => {
    setGameState("menu");
    setScore({ player: 0, ai: 0 });
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <canvas
        ref={canvasRef}
        className="rounded-lg shadow-2xl border-4 border-white/20 bg-[#1a1a2e]"
        style={{ touchAction: "none" }}
      />

      {gameState === "menu" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm z-10">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 m-4 text-center border border-white/20">
            <h1 className="text-4xl font-bold text-white mb-6">PONG</h1>
            <p className="text-white/80 mb-6 text-lg">Swipe left/right to move your paddle</p>
            <button
              onClick={handleStartGame}
              className="bg-[#e94560] text-white px-8 py-4 rounded-lg text-xl font-semibold hover:bg-[#d63447] transition-colors active:scale-95"
            >
              Start Game
            </button>
          </div>
        </div>
      )}

      {gameState === "paused" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm z-10">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 m-4 text-center border border-white/20">
            <h2 className="text-3xl font-bold text-white mb-6">PAUSED</h2>
            <div className="flex flex-col gap-4">
              <button
                onClick={handlePauseGame}
                className="bg-[#e94560] text-white px-8 py-4 rounded-lg text-xl font-semibold hover:bg-[#d63447] transition-colors active:scale-95"
              >
                Resume
              </button>
              <button
                onClick={handleBackToMenu}
                className="bg-white/20 text-white px-8 py-4 rounded-lg text-xl font-semibold hover:bg-white/30 transition-colors active:scale-95"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {gameState === "playing" && (
        <button
          onClick={handlePauseGame}
          className="mt-4 bg-white/20 text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/30 transition-colors active:scale-95"
          aria-label="Pause game"
        >
          Pause
        </button>
      )}
    </div>
  );
};

export default PongGame;

