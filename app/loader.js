"use client"

/**
 * @param {Object} options
 * @param {string} options.src
 * @param {number} options.width
 */
export default function imageLoader({ src: publicId, width }) {
  return `https://img.tifan.me/cdn-cgi/image/width=${width},format=auto/${publicId}`
}
