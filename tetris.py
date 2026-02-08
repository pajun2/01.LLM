"""Tetris game implementation using pygame."""

import pygame
import random
from typing import List, Tuple, Optional

# Initialize pygame
pygame.init()

# Colors
BLACK = (0, 0, 0)
WHITE = (255, 255, 255)
GRAY = (128, 128, 128)
COLORS = [
    (0, 255, 255),   # Cyan - I
    (255, 255, 0),   # Yellow - O
    (128, 0, 128),   # Purple - T
    (0, 255, 0),     # Green - S
    (255, 0, 0),     # Red - Z
    (0, 0, 255),     # Blue - J
    (255, 165, 0),   # Orange - L
]

# Game constants
BLOCK_SIZE = 30
BOARD_WIDTH = 10
BOARD_HEIGHT = 20
SCREEN_WIDTH = BLOCK_SIZE * (BOARD_WIDTH + 8)
SCREEN_HEIGHT = BLOCK_SIZE * BOARD_HEIGHT

# Tetromino shapes (each shape has 4 rotations)
SHAPES = [
    # I
    [
        [(0, 1), (1, 1), (2, 1), (3, 1)],
        [(2, 0), (2, 1), (2, 2), (2, 3)],
        [(0, 2), (1, 2), (2, 2), (3, 2)],
        [(1, 0), (1, 1), (1, 2), (1, 3)],
    ],
    # O
    [
        [(1, 0), (2, 0), (1, 1), (2, 1)],
        [(1, 0), (2, 0), (1, 1), (2, 1)],
        [(1, 0), (2, 0), (1, 1), (2, 1)],
        [(1, 0), (2, 0), (1, 1), (2, 1)],
    ],
    # T
    [
        [(1, 0), (0, 1), (1, 1), (2, 1)],
        [(1, 0), (1, 1), (2, 1), (1, 2)],
        [(0, 1), (1, 1), (2, 1), (1, 2)],
        [(1, 0), (0, 1), (1, 1), (1, 2)],
    ],
    # S
    [
        [(1, 0), (2, 0), (0, 1), (1, 1)],
        [(1, 0), (1, 1), (2, 1), (2, 2)],
        [(1, 1), (2, 1), (0, 2), (1, 2)],
        [(0, 0), (0, 1), (1, 1), (1, 2)],
    ],
    # Z
    [
        [(0, 0), (1, 0), (1, 1), (2, 1)],
        [(2, 0), (1, 1), (2, 1), (1, 2)],
        [(0, 1), (1, 1), (1, 2), (2, 2)],
        [(1, 0), (0, 1), (1, 1), (0, 2)],
    ],
    # J
    [
        [(0, 0), (0, 1), (1, 1), (2, 1)],
        [(1, 0), (2, 0), (1, 1), (1, 2)],
        [(0, 1), (1, 1), (2, 1), (2, 2)],
        [(1, 0), (1, 1), (0, 2), (1, 2)],
    ],
    # L
    [
        [(2, 0), (0, 1), (1, 1), (2, 1)],
        [(1, 0), (1, 1), (1, 2), (2, 2)],
        [(0, 1), (1, 1), (2, 1), (0, 2)],
        [(0, 0), (1, 0), (1, 1), (1, 2)],
    ],
]


class Tetromino:
    """Represents a tetromino piece."""
    
    def __init__(self, shape_index: int):
        """Initialize a tetromino.
        
        Args:
            shape_index: Index of the shape in SHAPES list.
        """
        self.shape_index = shape_index
        self.rotation = 0
        self.x = BOARD_WIDTH // 2 - 2
        self.y = 0
        self.color = COLORS[shape_index]
    
    def get_blocks(self) -> List[Tuple[int, int]]:
        """Get the current block positions.
        
        Returns:
            List of (x, y) tuples for each block.
        """
        shape = SHAPES[self.shape_index][self.rotation]
        return [(self.x + dx, self.y + dy) for dx, dy in shape]
    
    def rotate(self, direction: int = 1) -> None:
        """Rotate the tetromino.
        
        Args:
            direction: 1 for clockwise, -1 for counter-clockwise.
        """
        self.rotation = (self.rotation + direction) % 4


class Board:
    """Represents the game board."""
    
    def __init__(self):
        """Initialize an empty board."""
        self.grid: List[List[Optional[Tuple[int, int, int]]]] = [
            [None for _ in range(BOARD_WIDTH)] for _ in range(BOARD_HEIGHT)
        ]
    
    def is_valid_position(self, tetromino: Tetromino) -> bool:
        """Check if the tetromino position is valid.
        
        Args:
            tetromino: The tetromino to check.
            
        Returns:
            True if position is valid, False otherwise.
        """
        for x, y in tetromino.get_blocks():
            if x < 0 or x >= BOARD_WIDTH or y >= BOARD_HEIGHT:
                return False
            if y >= 0 and self.grid[y][x] is not None:
                return False
        return True
    
    def lock_tetromino(self, tetromino: Tetromino) -> None:
        """Lock the tetromino in place on the board.
        
        Args:
            tetromino: The tetromino to lock.
        """
        for x, y in tetromino.get_blocks():
            if 0 <= y < BOARD_HEIGHT:
                self.grid[y][x] = tetromino.color
    
    def clear_lines(self) -> int:
        """Clear completed lines and return the count.
        
        Returns:
            Number of lines cleared.
        """
        lines_cleared = 0
        y = BOARD_HEIGHT - 1
        while y >= 0:
            if all(cell is not None for cell in self.grid[y]):
                del self.grid[y]
                self.grid.insert(0, [None for _ in range(BOARD_WIDTH)])
                lines_cleared += 1
            else:
                y -= 1
        return lines_cleared
    
    def is_game_over(self) -> bool:
        """Check if the game is over.
        
        Returns:
            True if game is over, False otherwise.
        """
        return any(cell is not None for cell in self.grid[0])


class TetrisGame:
    """Main Tetris game class."""
    
    def __init__(self):
        """Initialize the game."""
        self.screen = pygame.display.set_mode((SCREEN_WIDTH, SCREEN_HEIGHT))
        pygame.display.set_caption("Tetris")
        self.clock = pygame.time.Clock()
        self.font = pygame.font.Font(None, 36)
        self.reset_game()
    
    def reset_game(self) -> None:
        """Reset the game state."""
        self.board = Board()
        self.current_piece = self._new_piece()
        self.next_piece = self._new_piece()
        self.score = 0
        self.level = 1
        self.lines_cleared = 0
        self.game_over = False
        self.fall_time = 0
        self.fall_speed = 500  # milliseconds
    
    def _new_piece(self) -> Tetromino:
        """Create a new random tetromino.
        
        Returns:
            A new Tetromino instance.
        """
        return Tetromino(random.randint(0, len(SHAPES) - 1))
    
    def _calculate_score(self, lines: int) -> int:
        """Calculate score based on lines cleared.
        
        Args:
            lines: Number of lines cleared.
            
        Returns:
            Score to add.
        """
        scores = {0: 0, 1: 100, 2: 300, 3: 500, 4: 800}
        return scores.get(lines, 0) * self.level
    
    def move(self, dx: int, dy: int) -> bool:
        """Move the current piece.
        
        Args:
            dx: Horizontal movement.
            dy: Vertical movement.
            
        Returns:
            True if move was successful, False otherwise.
        """
        self.current_piece.x += dx
        self.current_piece.y += dy
        if not self.board.is_valid_position(self.current_piece):
            self.current_piece.x -= dx
            self.current_piece.y -= dy
            return False
        return True
    
    def rotate(self) -> bool:
        """Rotate the current piece.
        
        Returns:
            True if rotation was successful, False otherwise.
        """
        self.current_piece.rotate()
        if not self.board.is_valid_position(self.current_piece):
            self.current_piece.rotate(-1)
            return False
        return True
    
    def hard_drop(self) -> None:
        """Drop the piece instantly to the bottom."""
        while self.move(0, 1):
            pass
        self._lock_piece()
    
    def _lock_piece(self) -> None:
        """Lock the current piece and spawn a new one."""
        self.board.lock_tetromino(self.current_piece)
        lines = self.board.clear_lines()
        self.lines_cleared += lines
        self.score += self._calculate_score(lines)
        self.level = self.lines_cleared // 10 + 1
        self.fall_speed = max(100, 500 - (self.level - 1) * 50)
        
        self.current_piece = self.next_piece
        self.next_piece = self._new_piece()
        
        if not self.board.is_valid_position(self.current_piece):
            self.game_over = True
    
    def update(self, dt: int) -> None:
        """Update game state.
        
        Args:
            dt: Time delta in milliseconds.
        """
        if self.game_over:
            return
        
        self.fall_time += dt
        if self.fall_time >= self.fall_speed:
            self.fall_time = 0
            if not self.move(0, 1):
                self._lock_piece()
    
    def draw(self) -> None:
        """Draw the game."""
        self.screen.fill(BLACK)
        
        # Draw board border
        pygame.draw.rect(
            self.screen, WHITE,
            (0, 0, BLOCK_SIZE * BOARD_WIDTH, BLOCK_SIZE * BOARD_HEIGHT), 2
        )
        
        # Draw grid
        for y in range(BOARD_HEIGHT):
            for x in range(BOARD_WIDTH):
                cell = self.board.grid[y][x]
                if cell is not None:
                    pygame.draw.rect(
                        self.screen, cell,
                        (x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1,
                         BLOCK_SIZE - 2, BLOCK_SIZE - 2)
                    )
        
        # Draw current piece
        if not self.game_over:
            for x, y in self.current_piece.get_blocks():
                if y >= 0:
                    pygame.draw.rect(
                        self.screen, self.current_piece.color,
                        (x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1,
                         BLOCK_SIZE - 2, BLOCK_SIZE - 2)
                    )
        
        # Draw sidebar
        sidebar_x = BLOCK_SIZE * BOARD_WIDTH + 20
        
        # Draw next piece preview
        next_text = self.font.render("Next:", True, WHITE)
        self.screen.blit(next_text, (sidebar_x, 20))
        
        for dx, dy in SHAPES[self.next_piece.shape_index][0]:
            pygame.draw.rect(
                self.screen, self.next_piece.color,
                (sidebar_x + dx * BLOCK_SIZE, 60 + dy * BLOCK_SIZE,
                 BLOCK_SIZE - 2, BLOCK_SIZE - 2)
            )
        
        # Draw score
        score_text = self.font.render(f"Score: {self.score}", True, WHITE)
        self.screen.blit(score_text, (sidebar_x, 180))
        
        # Draw level
        level_text = self.font.render(f"Level: {self.level}", True, WHITE)
        self.screen.blit(level_text, (sidebar_x, 220))
        
        # Draw lines
        lines_text = self.font.render(f"Lines: {self.lines_cleared}", True, WHITE)
        self.screen.blit(lines_text, (sidebar_x, 260))
        
        # Draw game over
        if self.game_over:
            game_over_text = self.font.render("GAME OVER", True, WHITE)
            text_rect = game_over_text.get_rect(
                center=(BLOCK_SIZE * BOARD_WIDTH // 2, BLOCK_SIZE * BOARD_HEIGHT // 2)
            )
            self.screen.blit(game_over_text, text_rect)
            
            restart_text = self.font.render("Press R to restart", True, WHITE)
            restart_rect = restart_text.get_rect(
                center=(BLOCK_SIZE * BOARD_WIDTH // 2,
                        BLOCK_SIZE * BOARD_HEIGHT // 2 + 40)
            )
            self.screen.blit(restart_text, restart_rect)
        
        pygame.display.flip()
    
    def handle_input(self, event: pygame.event.Event) -> bool:
        """Handle input events.
        
        Args:
            event: Pygame event to handle.
            
        Returns:
            False if game should quit, True otherwise.
        """
        if event.type == pygame.QUIT:
            return False
        
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_ESCAPE:
                return False
            
            if self.game_over:
                if event.key == pygame.K_r:
                    self.reset_game()
            else:
                if event.key == pygame.K_LEFT:
                    self.move(-1, 0)
                elif event.key == pygame.K_RIGHT:
                    self.move(1, 0)
                elif event.key == pygame.K_DOWN:
                    self.move(0, 1)
                elif event.key == pygame.K_UP:
                    self.rotate()
                elif event.key == pygame.K_SPACE:
                    self.hard_drop()
        
        return True
    
    def run(self) -> None:
        """Run the game loop."""
        running = True
        while running:
            dt = self.clock.tick(60)
            
            for event in pygame.event.get():
                if not self.handle_input(event):
                    running = False
            
            self.update(dt)
            self.draw()
        
        pygame.quit()


def main() -> None:
    """Entry point for the game."""
    game = TetrisGame()
    game.run()


if __name__ == "__main__":
    main()
