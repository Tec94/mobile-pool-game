// <html data-os>: ios or android, none on a computer. It runs in <head> before the page paints, so the hero's CSS shows
// this device's buttons from the first frame. iPadOS says Macintosh: a Mac with a touch screen is an iPad.
{ const ua = navigator.userAgent, os = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : '';
  if (os) document.documentElement.dataset.os = os; }
