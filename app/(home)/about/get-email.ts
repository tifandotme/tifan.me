"use server"

// Served on demand so the address is in neither the HTML nor the client bundle.
export async function getEmail() {
  return process.env["NEXT_PUBLIC_EMAIL"] ?? ""
}
