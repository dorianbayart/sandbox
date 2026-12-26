'use strict'



document.addEventListener('DOMContentLoaded', () => {
  // Defer the loading of the profile picture video
  setTimeout(() => {
    const video = document.getElementById('profilePicture')
    const sources = [...video.querySelectorAll('source')]
    for (const source of sources) source.src = source.dataset.src

    // No gateway answers: show the still picture instead of the pixellated one
    sources.at(-1).addEventListener('error', () => video.poster = 'assets/26_optimized.avif')
    video.load()
  }, 750)

  // Update the footer with the current year date
  const currentYear = new Date().getFullYear()
  document.getElementById('footer').innerHTML = `&copy; ${currentYear} - Made with &#9829; by <a href="https://github.com/dorianbayart" rel="me" title="DorianBayart on GitHub" target="_blank">0xDBA</a>`
})
