// Search results for the static copy, in the same order and with the same cards
// as the WordPress search it replaces.
(function () {
  'use strict'
  var PER_PAGE = 4
  var STOP =
    ' about an are as at be by com for from how in is it of on or that the this to was what when where who will with www '
  var params = new URLSearchParams(location.search)
  var query = params.get('s') || ''
  var clean = query.toLowerCase().trim()

  function terms(q) {
    if (!q) return []
    var out = []
    q.replace(/"([^"]+)"|[^\s",+]+/g, function (word, quoted) {
      var w = (quoted || word).trim()
      if (w && (quoted || (w.length > 1 && STOP.indexOf(' ' + w + ' ') < 0))) out.push(w)
      return ''
    })
    // WordPress falls back to the whole phrase when only common words are left.
    return out.length ? out : [q]
  }

  var words = terms(clean)
  var phrase = clean.replace(/"/g, '')

  function rank(item) {
    var title = item.t.toLowerCase()
    var hits = words.filter(function (w) {
      return title.indexOf(w) >= 0
    }).length
    if (words.length < 2) return hits ? 0 : 1
    if (title.indexOf(phrase) >= 0) return 1
    if (hits === words.length) return 2
    if (hits) return 3
    return item.x.toLowerCase().indexOf(phrase) >= 0 ? 5 : 6
  }

  // The list is already newest first, and sorting keeps that order within a rank.
  var found = window.ffcSearchItems.filter(function (item) {
    var all = (item.t + ' ' + item.x).toLowerCase()
    return words.every(function (w) {
      return all.indexOf(w) >= 0
    })
  })
  if (clean) {
    found = found
      .map(function (item, i) {
        return { item: item, r: rank(item), i: i }
      })
      .sort(function (a, b) {
        return a.r - b.r || a.i - b.i
      })
      .map(function (x) {
        return x.item
      })
  }

  var pages = Math.ceil(found.length / PER_PAGE)
  var page = Math.min(Math.max(parseInt(params.get('page'), 10) || 1, 1), pages || 1)

  function link(n) {
    return '?s=' + encodeURIComponent(query) + (n > 1 ? '&page=' + n : '')
  }
  function number(n) {
    return (
      '<li' +
      (n === page ? ' class="active"' : '') +
      '><a href="' +
      link(n) +
      '"' +
      (n === page ? ' aria-current="page"' : '') +
      '><span class="screen-reader-text">Page</span> ' +
      n +
      '</a></li>\n'
    )
  }
  function pagination() {
    if (pages < 2) return ''
    var gap =
      '<li class="pagination-omission"><span class="screen-reader-text">Interim pages omitted</span> \u2026</li>\n'
    var from = Math.max(page - 2, 1)
    var to = Math.min(page < 3 ? Math.max(page + 2, 3) : page + 2, pages)
    var out = ''
    if (page > 1)
      out +=
        '<li class="pagination-previous"><a href="' +
        link(page - 1) +
        '">\u00ab <span class="screen-reader-text">Go to</span> Previous Page</a></li>\n'
    if (from > 1) out += number(1) + (from > 2 ? gap : '')
    for (var n = from; n <= to; n++) out += number(n)
    if (to < pages) out += (to < pages - 1 ? gap : '') + number(pages)
    if (page < pages)
      out +=
        '<li class="pagination-next"><a href="' +
        link(page + 1) +
        '"><span class="screen-reader-text">Go to</span> Next Page \u00bb</a></li>\n'
    return (
      '<div class="archive-pagination pagination" role="navigation" aria-label="Pagination"><ul>' +
      out +
      '</ul></div>'
    )
  }

  var main = document.getElementById('genesis-content')
  main.innerHTML = found.length
    ? found
        .slice((page - 1) * PER_PAGE, page * PER_PAGE)
        .map(function (item) {
          return item.h
        })
        .join('') + pagination()
    : '<div class="entry"><p>Sorry, no content matched your criteria.</p></div>'
  if (!found.length) document.body.classList.replace('search-results', 'search-no-results')
  document.querySelector('.archive-title').textContent = 'Search Results for: ' + query
  document.title = query + ' | Southampton Friends Meeting'
})()
