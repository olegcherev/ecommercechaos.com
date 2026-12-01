import { NextRequest, NextResponse } from 'next/server';

// Simple in-memory rate limiting (in production, use Redis or similar)
const submissionTimes = new Map<string, number[]>();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_SUBMISSIONS_PER_WINDOW = 3;

function getClientIdentifier(request: NextRequest): string {
  // Use IP address for rate limiting
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown';
  return ip;
}

// Use a lock to prevent race conditions in concurrent requests
// Each identifier has a promise chain that serializes operations
const rateLimitLocks = new Map<string, Promise<boolean>>();

function checkRateLimit(identifier: string): Promise<boolean> {
  // Get or create a lock promise for this identifier
  // CRITICAL: Update the map immediately to prevent race conditions
  let lock = rateLimitLocks.get(identifier);
  if (!lock) {
    // Create and store the initial lock promise atomically
    lock = Promise.resolve(true);
    rateLimitLocks.set(identifier, lock);
  }
  
  // Chain the rate limit check to ensure atomicity
  // Each request waits for the previous one to complete before checking/updating
  const checkPromise = lock.then(() => {
    const now = Date.now();
    const times = submissionTimes.get(identifier) || [];
    
    // Remove old entries outside the window
    const recentTimes = times.filter(time => now - time < RATE_LIMIT_WINDOW);
    
    if (recentTimes.length >= MAX_SUBMISSIONS_PER_WINDOW) {
      return false; // Rate limit exceeded
    }
    
    // Add current submission time atomically
    recentTimes.push(now);
    submissionTimes.set(identifier, recentTimes);
    
    return true; // Allowed
  });
  
  // Update the lock to the new promise atomically
  rateLimitLocks.set(identifier, checkPromise);
  
  return checkPromise;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, message } = body;

    // Rate limiting check
    const clientId = getClientIdentifier(request);
    const isAllowed = await checkRateLimit(clientId);
    if (!isAllowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    // Validate required fields
    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      );
    }

    // Basic spam detection - check for suspicious patterns
    const suspiciousPatterns = [
      /http[s]?:\/\//i, // URLs
      /<script/i, // Script tags
      /\[url\]/i, // Forum-style links
    ];
    
    const combinedText = `${name} ${email} ${message}`.toLowerCase();
    if (suspiciousPatterns.some(pattern => pattern.test(combinedText))) {
      return NextResponse.json(
        { error: 'Invalid content detected' },
        { status: 400 }
      );
    }

    // TODO: Implement actual email sending logic here
    // For now, we'll just log the data
    console.log('Contact form submission:', { name, email, message });

    // In production, you would:
    // 1. Send email via service like SendGrid, Resend, or Nodemailer
    // 2. Store in database
    // 3. Send notification

    return NextResponse.json(
      { message: 'Message sent successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Contact form error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

