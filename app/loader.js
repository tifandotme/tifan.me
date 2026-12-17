"use client"

/**
 * @param {Object} options
 * @param {string} options.src
 * @param {number} options.width
 */
export default function imageLoader({ src, width }) {
  return `https://img.tifan.me/cdn-cgi/image/width=${width},format=auto,onerror=redirect/${src}`
}
