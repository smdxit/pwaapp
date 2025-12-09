
import { FoodItem } from '../../types';

/**
 * VISUAL VIRALITY ENGINE (Phase 4)
 * Generates a high-fidelity, branded social asset client-side.
 * 
 * Composites:
 * 1. User's Food Photo (Background)
 * 2. Gradient Overlay (Legibility)
 * 3. Data Layer (Calories, Macros, NOVA)
 * 4. Branding (Nutriqs Logo)
 */

interface CardData {
    imageSrc: string;
    foodName: string;
    totalCalories: number;
    macros: { protein: number; carbs: number; fat: number };
    novaScore: number;
    userName: string;
}

interface LevelUpCardData {
    level: number;
    xp: number;
    userName: string;
}

interface ProgressCardData {
    startWeight: number;
    currentWeight: number;
    streak: number;
    userName: string;
}

// Polyfill-like helper for rounded rectangles to ensure support on older iOS versions
const drawRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
};

export const generateShareCard = async (data: CardData): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Ensure fonts are ready before drawing
    await document.fonts.ready;

    // Standard Instagram Portrait Aspect Ratio (4:5) -> High Res
    const WIDTH = 1080;
    const HEIGHT = 1350;
    
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    // 1. Load Image
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = data.imageSrc;
    
    await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        // Fallback for errors
        img.onerror = () => resolve(); 
    });

    // 2. Draw Background (Center Crop/Fill)
    const scale = Math.max(WIDTH / img.width, HEIGHT / img.height);
    const x = (WIDTH / 2) - (img.width / 2) * scale;
    const y = (HEIGHT / 2) - (img.height / 2) * scale;
    ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

    // 3. Gradient Overlay (Bottom Up)
    const gradient = ctx.createLinearGradient(0, HEIGHT / 2, 0, HEIGHT);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.6, "rgba(0,0,0,0.7)");
    gradient.addColorStop(1, "rgba(0,0,0,0.9)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 4. Branding (Top Left)
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 40px Poppins, sans-serif";
    ctx.fillText("Nutriqs", 60, 100);
    
    // Green Dot
    ctx.fillStyle = "#27AE60";
    ctx.beginPath();
    ctx.arc(40, 85, 10, 0, 2 * Math.PI);
    ctx.fill();

    // 5. Data Layer (Bottom)
    const startY = HEIGHT - 120;
    
    // Food Name
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 80px Poppins, sans-serif";
    ctx.fillText(data.foodName, 60, startY - 250);

    // Calories (Hero Metric)
    ctx.fillStyle = "#27AE60";
    ctx.font = "bold 140px Poppins, sans-serif";
    ctx.fillText(`${data.totalCalories}`, 60, startY - 100);
    
    ctx.fillStyle = "#AAAAAA";
    ctx.font = "50px Poppins, sans-serif";
    ctx.fillText("kcal", 420, startY - 100);

    // Macros Bar
    const macroY = startY - 20;
    const drawMacro = (label: string, val: number, x: number) => {
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 40px Poppins, sans-serif";
        ctx.fillText(`${val}g`, x, macroY);
        ctx.fillStyle = "#AAAAAA";
        ctx.font = "30px Poppins, sans-serif";
        ctx.fillText(label, x, macroY + 40);
    };

    drawMacro("Protein", data.macros.protein, 60);
    drawMacro("Carbs", data.macros.carbs, 360);
    drawMacro("Fat", data.macros.fat, 660);

    // NOVA Badge (Top Right)
    const novaColor = data.novaScore > 3 ? "#E67E22" : "#27AE60"; // Orange or Green
    ctx.fillStyle = novaColor;
    
    // Compatible rounded rect drawing
    drawRoundedRect(ctx, WIDTH - 220, 60, 160, 60, 30);
    ctx.fill();
    
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 30px Poppins, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`NOVA ${data.novaScore}`, WIDTH - 140, 100);
    ctx.textAlign = "left"; // Reset
    
    // URL Watermark (Bottom Right)
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.font = "30px Poppins, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("nutriqs.app", WIDTH - 60, HEIGHT - 40);
    ctx.textAlign = "left";

    // 6. Export to Blob
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            resolve(blob);
        }, 'image/jpeg', 0.9);
    });
};

export const generateLevelUpCard = async (data: LevelUpCardData): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    await document.fonts.ready;

    // Square format for achievement
    const SIZE = 1080;
    canvas.width = SIZE;
    canvas.height = SIZE;

    // 1. Background (Radial Gradient)
    const gradient = ctx.createRadialGradient(SIZE/2, SIZE/2, 100, SIZE/2, SIZE/2, SIZE);
    gradient.addColorStop(0, "#34495E");
    gradient.addColorStop(1, "#1A252F");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SIZE, SIZE);

    // 2. Confetti / Particles (Simulated)
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for(let i=0; i<50; i++) {
        const x = Math.random() * SIZE;
        const y = Math.random() * SIZE;
        const r = Math.random() * 5 + 2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI*2);
        ctx.fill();
    }

    // 3. Center Badge Circle
    ctx.fillStyle = "#E67E22"; // Coral
    ctx.beginPath();
    ctx.arc(SIZE/2, SIZE/2 - 50, 200, 0, Math.PI*2);
    ctx.fill();

    // 4. Branding
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 40px Poppins, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Nutriqs Level Up", SIZE/2, 80);

    // 5. Level Text
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 180px Poppins, sans-serif";
    ctx.fillText(`${data.level}`, SIZE/2, SIZE/2 + 20);
    
    ctx.font = "bold 60px Poppins, sans-serif";
    ctx.fillText("LEVEL REACHED", SIZE/2, SIZE/2 + 100);

    // 6. XP Subtext
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "40px Poppins, sans-serif";
    ctx.fillText(`${data.xp} Total XP • ${data.userName}`, SIZE/2, SIZE - 100);
    
    // URL Watermark
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.font = "30px Poppins, sans-serif";
    ctx.fillText("nutriqs.app", SIZE/2, SIZE - 40);

    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            resolve(blob);
        }, 'image/jpeg', 0.9);
    });
};

export const generateProgressCard = async (data: ProgressCardData): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    await document.fonts.ready;

    // Portrait 4:5
    const WIDTH = 1080;
    const HEIGHT = 1350;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    // 1. Background
    ctx.fillStyle = "#F9F9F9";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 2. Branding (Top)
    ctx.fillStyle = "#34495E";
    ctx.font = "bold 40px Poppins, sans-serif";
    ctx.fillText("Nutriqs", 60, 100);
    ctx.fillStyle = "#27AE60";
    ctx.beginPath();
    ctx.arc(40, 85, 10, 0, 2 * Math.PI);
    ctx.fill();

    // 3. Header
    ctx.fillStyle = "#34495E";
    ctx.font = "bold 60px Poppins, sans-serif";
    ctx.fillText("Progress Update", 60, 300);

    // 4. Main Stats (Big Number)
    const diff = (data.startWeight - data.currentWeight).toFixed(1);
    const isLoss = data.startWeight >= data.currentWeight;
    
    ctx.fillStyle = "#27AE60";
    ctx.font = "bold 200px Poppins, sans-serif";
    ctx.fillText(isLoss ? `-${diff}` : `+${(Number(diff)*-1).toFixed(1)}`, 60, 550);
    
    ctx.fillStyle = "#AAAAAA";
    ctx.font = "60px Poppins, sans-serif";
    ctx.fillText("kg", 600, 550);

    // 5. Chart Visualization (Simulated Trend Line)
    // Draw a simplified graph area
    const chartY = 700;
    const chartH = 400;
    const chartW = WIDTH - 120;
    
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(60, chartY + chartH);
    ctx.lineTo(60 + chartW, chartY + chartH); // X axis
    ctx.stroke();

    // Draw Trend Line
    ctx.strokeStyle = "#27AE60";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    
    // Simulate 4 points
    ctx.moveTo(60, chartY + 100);
    ctx.bezierCurveTo(
        60 + chartW/3, chartY + 150, 
        60 + 2*chartW/3, chartY + 250, 
        60 + chartW, chartY + 350
    );
    ctx.stroke();

    // 6. Streak Footer
    ctx.fillStyle = "#34495E";
    ctx.font = "bold 40px Poppins, sans-serif";
    ctx.fillText("Current Streak", 60, HEIGHT - 100);
    
    ctx.fillStyle = "#E67E22"; // Coral
    ctx.font = "bold 40px Poppins, sans-serif";
    ctx.fillText(`🔥 ${data.streak} Days`, 400, HEIGHT - 100);
    
    // URL Watermark
    ctx.fillStyle = "rgba(52, 73, 94, 0.4)";
    ctx.font = "30px Poppins, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("nutriqs.app", WIDTH - 60, HEIGHT - 40);
    ctx.textAlign = "left";

    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            resolve(blob);
        }, 'image/jpeg', 0.9);
    });
};