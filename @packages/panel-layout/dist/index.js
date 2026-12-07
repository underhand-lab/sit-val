import { jsx as I, Fragment as fe, jsxs as Z } from "react/jsx-runtime";
import ge, { useState as j, useRef as B, useEffect as G, useMemo as ne, useCallback as _, useImperativeHandle as he, useLayoutEffect as be, forwardRef as me } from "react";
import { Separator as ve, Group as se, Panel as ie } from "react-resizable-panels";
const J = {
  background: "var(--panel-background, #e9edf5)",
  box: "var(--panel-box, #fff)",
  text: "var(--panel-text, #1c244a)",
  primary: "var(--panel-primary, #6799fa)"
}, ee = {
  space: { xs: 4, md: 10 },
  radius: { sm: 5, md: 10 }
}, ae = () => Math.random().toString(36).substring(2, 11);
function ye(e, a, o) {
  const [i, g] = j(o?.groups || []), [l, t] = j(o?.activeTabMap || {}), p = B(/* @__PURE__ */ new Set()), r = B([]);
  G(() => {
    o && (o.groups && g(o.groups), o.activeTabMap && t(o.activeTabMap));
  }, [o]);
  const m = ne(() => e.reduce((u, v) => ({ ...u, [v.id]: v }), {}), [e]);
  return G(() => {
    g((u) => {
      const v = new Set(e.map((s) => s.id));
      let c = u.map((s) => s.map((n) => ({
        ...n,
        tabs: n.tabs.filter((S) => v.has(S))
      })).filter((n) => n.tabs.length > 0)).filter((s) => s.length > 0);
      c.length === 0 && (c = [[{ id: u[0]?.[0]?.id || ae(), tabs: [] }]]);
      const d = new Set(c.flatMap((s) => s.flatMap((n) => n.tabs)));
      return e.forEach((s) => {
        d.has(s.id) || c[0][0].tabs.push(s.id);
      }), c;
    });
  }, [e]), G(() => {
    const u = i.flatMap((s) => s.flatMap((n) => n.tabs)), v = u.filter((s) => !p.current.has(s)), c = v.length === 1 ? v[0] : void 0, d = r.current;
    t((s) => {
      const n = { ...s };
      return i.forEach((S) => {
        S.forEach((f) => {
          const x = f.id;
          if (c && f.tabs.includes(c))
            n[x] = c;
          else if (!f.tabs.includes(n[x]) && f.tabs.length > 0) {
            const N = s[x];
            let U = f.tabs[0];
            if (N) {
              const H = d.flat().find((W) => W.id === f.id);
              if (H) {
                const W = H.tabs.indexOf(N);
                W !== -1 && (U = f.tabs[Math.min(W, f.tabs.length - 1)]);
              }
            }
            n[x] = U;
          } else f.tabs.length === 0 && n[x] && delete n[x];
        });
      }), n;
    }), p.current = new Set(u), r.current = i;
  }, [i]), {
    groups: i,
    itemsMap: m,
    activeTabMap: l,
    setActiveTabMap: t,
    handleDropLogic: (u, v, c, d) => {
      const s = i.map((f) => f.map((x) => ({ ...x, tabs: [...x.tabs] }))), n = s[u.cIdx][u.rIdx].tabs[u.iIdx];
      if (s[u.cIdx][u.rIdx].tabs.splice(u.iIdx, 1), c === "center") {
        const f = s[v.cIdx][v.rIdx].tabs;
        f.splice(d ?? f.length, 0, n);
      } else if (c === "left" || c === "right") {
        const f = c === "right" ? v.cIdx + 1 : v.cIdx;
        s.splice(f, 0, [{ id: ae(), tabs: [n] }]);
      } else {
        const f = c === "bottom" ? v.rIdx + 1 : v.rIdx;
        s[v.cIdx].splice(f, 0, { id: ae(), tabs: [n] });
      }
      const S = s.map((f) => f.filter((x) => x.tabs.length > 0)).filter((f) => f.length > 0);
      g(S), a?.(S.flatMap((f) => f.flatMap((x) => x.tabs)).map((f) => m[f]));
    },
    setGroups: g
  };
}
function pe(e, a) {
  const { currentTarget: o, clientX: i, clientY: g } = e;
  return { element: o, clientX: i, clientY: g, tabBar: a ? o : void 0 };
}
function Se(e, a, o, i, g) {
  const {
    groups: l,
    itemsMap: t,
    activeTabMap: p,
    setActiveTabMap: r,
    handleDropLogic: m,
    setGroups: h
  } = ye(e, a, g), u = B(null), [v, c] = j(null), [d, s] = j(null), [n, S] = j(null), f = B(null), x = B(e.length), N = B(l);
  G(() => {
    let D = !1, R = {};
    if (e.length > x.current) {
      const L = N.current.flatMap((T) => T).flatMap((T) => T.tabs), M = e.filter((T) => !L.includes(T.id));
      if (M.length === 1) {
        const T = M[0];
        f.current = T.id, l.forEach((F) => F.forEach((k) => {
          k.tabs.includes(T.id) && (R[k.id] = T.id, D = !0);
        }));
      }
    }
    const C = f.current, w = N.current;
    r((L) => {
      const M = { ...L, ...R };
      let T = D;
      return l.forEach((F) => {
        F.forEach((k) => {
          const A = k.id, $ = M[A];
          if (C && k.tabs.includes(C))
            $ !== C && (M[A] = C, T = !0);
          else if ((!$ || !k.tabs.includes($)) && k.tabs.length > 0) {
            let K = k.tabs[0];
            if ($) {
              const te = w.flat().find((Q) => Q.id === k.id);
              if (te) {
                const Q = te.tabs.indexOf($), y = Math.min(Q, k.tabs.length - 1);
                K = k.tabs[Math.max(0, y)];
              }
            }
            M[A] = K, T = !0;
          }
        });
      }), T ? M : L;
    }), f.current = null, x.current = e.length, N.current = l;
  }, [l, e, r, a]);
  const U = (D, R, C, w) => {
    const L = u.current;
    if (!L || L.cIdx === D && L.rIdx === R && l[D][R].tabs.length === 1) return null;
    if (w === "center") return w;
    const M = C.element.getBoundingClientRect(), T = C.clientX - M.left, F = C.clientY - M.top, k = 0.2;
    let A = "center";
    return T < M.width * k ? A = "left" : T > M.width * (1 - k) ? A = "right" : !C.tabBar && F < M.height * k ? A = "top" : !C.tabBar && F > M.height * (1 - k) && (A = "bottom"), o && (A === "left" || A === "right") && l.length >= o && (A = "center"), i && (A === "top" || A === "bottom") && l[D].length >= i && (A = "center"), A;
  }, H = (D, R, C) => {
    const w = u.current;
    if (!C.tabBar || w?.cIdx !== D || w.rIdx !== R) return null;
    const L = l[D]?.[R]?.tabs;
    if (!L?.[w.iIdx]) return null;
    const M = Array.from(C.tabBar.querySelectorAll("[data-panel-tab-list] > [data-panel-tab]")).find((k) => {
      const { left: A, width: $ } = k.getBoundingClientRect();
      return C.clientX < A + $ / 2;
    }), T = M ? Number(M.dataset.panelTab) : L.length, F = T > w.iIdx ? T - 1 : T;
    return { source: w, slot: T, index: F };
  }, W = (D, R, C) => {
    const w = H(D, R, C);
    return w ? (w.index !== w.source.iIdx && m(w.source, { cIdx: D, rIdx: R }, "center", w.index), E(), !0) : !1;
  }, Y = (D, R, C, w) => {
    const L = H(D, R, C);
    s(L && L.index !== L.source.iIdx ? { cIdx: D, rIdx: R, slot: L.slot } : null);
    const M = L ? null : U(D, R, C, w);
    c(M ? { cIdx: D, rIdx: R } : null), S(M);
  }, z = (D, R, C) => {
    const w = u.current;
    if (!w) return;
    const L = l[w.cIdx][w.rIdx].tabs[w.iIdx], M = l[D][R].id;
    f.current = L, m(w, { cIdx: D, rIdx: R }, C), C === "center" && r((T) => ({ ...T, [M]: L })), E();
  }, b = () => {
    c(null), S(null), s(null);
  }, E = () => {
    u.current = null, b();
  };
  return {
    groups: l,
    itemsMap: t,
    activeTabMap: p,
    setActiveTabMap: r,
    setDraggedPos: (D) => {
      u.current = D;
    },
    getPanelDropZone: U,
    dragOverPos: v,
    dropZone: n,
    tabInsertion: d,
    commitTabReorder: W,
    lastInteractedItemId: f,
    previewPanelDrop: Y,
    onPanelDragOver: (D, R, C, w) => Y(D, R, pe(C, w), w),
    onPanelDrop: z,
    onPanelDragLeave: b,
    handleDragEnd: E,
    setGroups: h
  };
}
function xe(e, a, o) {
  const i = B(/* @__PURE__ */ new Map()), g = B([]), l = B(null), t = ne(() => e.map((r) => {
    let m = i.current.get(r);
    return m || (m = String(r.id || r.uuid || Math.random().toString(36).substring(2, 11)), i.current.set(r, m), g.current.length > 0 && !g.current.includes(r) && (l.current = m)), { id: m, data: r };
  }), [e]), p = _((r, m, h, u, v, c) => {
    const d = c(r);
    if (d) {
      if (u[m] === r && h.length > 1) {
        const s = h.indexOf(r), n = s === h.length - 1 ? h[s - 1] : h[s + 1];
        v((S) => ({ ...S, [m]: n }));
      }
      a ? a(d, r) : o && o(e.filter((s) => s !== d));
    }
  }, [e, a, o]);
  return {
    wrappedItems: t,
    idRegistry: i,
    newlyAddedIdRef: l,
    prevItemsRef: g,
    handleRemoveItem: p
  };
}
function Ie(e, a, o, i, g) {
  const [l, t] = j([]);
  return G(() => {
    const p = l[0];
    if (!p) return;
    const r = e.find((d) => d.data === p.item), m = a.flat(), h = m.find((d) => d.id === p.rowId);
    if (r && !m.some((d) => d.tabs.includes(r.id)) || (t((d) => d.slice(1)), !r || !h)) return;
    const u = a.map((d) => d.map((s) => {
      const n = s.tabs.filter((S) => S !== r.id);
      if (s.id === h.id) {
        const S = p.afterId ? n.indexOf(p.afterId) : -1;
        n.splice(S < 0 ? n.length : S + 1, 0, r.id);
      }
      return { ...s, tabs: n };
    }).filter((s) => s.tabs.length)).filter((d) => d.length);
    o(u), i((d) => ({ ...d, [h.id]: r.id }));
    const v = e.filter((d) => d !== r), c = v.findIndex((d) => d.id === p.afterId);
    c >= 0 && e[c + 1] !== r && (v.splice(c + 1, 0, r), g(v));
  }, [l, e, a, o, i, g]), (p, r, m) => {
    t((h) => [...h, { item: p, rowId: r, afterId: m }]);
  };
}
const V = (e) => {
  const a = {}, o = {};
  return e?.groups && e.groups.forEach((i, g) => {
    i[0]?.width !== void 0 && (a[`col-${g}`] = i[0].width);
    const l = {};
    i.forEach((t) => {
      t.height !== void 0 && (l[t.id] = t.height);
    }), o[g] = l;
  }), { colSizes: a, rowSizesMap: o };
};
function De(e, a, o) {
  const [i, g] = j(() => V(e).colSizes), [l, t] = j(() => V(e).rowSizesMap), p = _((h, u, v) => {
    if (v !== "center")
      if (v === "left" || v === "right") {
        const c = [];
        for (let f = 0; f < a.length; f++)
          c.push(i[`col-${f}`] ?? 100 / a.length);
        const s = c[h] / 2, n = [...c];
        n[h] = s, n.splice(v === "left" ? h : h + 1, 0, s);
        const S = {};
        n.forEach((f, x) => {
          S[`col-${x}`] = f;
        }), g(S);
      } else {
        const c = a[h];
        if (c && c[u]) {
          const d = c[u], s = l[h] || {}, n = {};
          c.forEach((x) => {
            n[x.id] = s[x.id] ?? 100 / c.length;
          });
          const f = n[d.id] / 2;
          t((x) => ({
            ...x,
            [h]: {
              ...n,
              [d.id]: f,
              "pending-split-size": f
            }
          }));
        }
      }
    o(h, u, v);
  }, [o, a, i, l]), [r, m] = j(e);
  return G(() => {
    if (e !== r) {
      m(e);
      const { colSizes: h, rowSizesMap: u } = V(e);
      g(h), t(u);
    }
  }, [e, r]), G(() => {
    if (e?.groups) {
      const { colSizes: h, rowSizesMap: u } = V(e);
      g(h), t(u);
    }
  }, [e]), {
    colSizes: i,
    setColSizes: g,
    rowSizesMap: l,
    setRowSizesMap: t,
    onPanelDrop: p,
    updateFromLayout: (h) => {
      const { colSizes: u, rowSizesMap: v } = V(h);
      g(u), t(v);
    }
  };
}
function Re({
  items: e,
  onRemoveItem: a,
  onReorderItems: o,
  layout: i,
  onLayoutChange: g,
  onLayoutChangeEnd: l,
  maxColumns: t,
  maxRows: p
}, r) {
  const {
    wrappedItems: m,
    idRegistry: h,
    newlyAddedIdRef: u,
    prevItemsRef: v,
    handleRemoveItem: c
  } = xe(e, a, o), d = _((y) => {
    o?.(y.map((P) => P.data));
  }, [o]), s = Se(m, d, t, p, i), {
    groups: n,
    itemsMap: S,
    activeTabMap: f,
    setActiveTabMap: x,
    lastInteractedItemId: N,
    onPanelDrop: U,
    getPanelDropZone: H
  } = s, W = Ie(m, n, s.setGroups, x, d), Y = B(null), z = (y) => {
    Y.current = y;
  }, b = (y) => n.flat().find((P) => P.tabs.includes(y));
  he(r, () => ({
    getInternalId: (y) => h.current.get(y),
    placeItemInLastPanel(y) {
      const P = Y.current;
      P && n.some((O) => O.some((q) => q.id === P)) && W(y, P, f[P]);
    },
    activateItem(y) {
      const P = b(y);
      P && x((O) => O[P.id] === y ? O : { ...O, [P.id]: y });
    }
  }));
  const {
    colSizes: E,
    setColSizes: D,
    rowSizesMap: R,
    setRowSizesMap: C,
    onPanelDrop: w
  } = De(i, n, U), L = (y, P, O, q) => {
    if (s.commitTabReorder(y, P, O)) return;
    const oe = H(y, P, O, q);
    oe ? w(y, P, oe) : s.handleDragEnd();
  }, M = B({ colCount: n.length, rowCounts: n.map((y) => y.length) }), T = n.length !== M.current.colCount, F = n.some((y, P) => y.length !== (M.current.rowCounts[P] || 0));
  G(() => {
    M.current = { colCount: n.length, rowCounts: n.map((y) => y.length) };
  }, [n]), u.current && (N.current = u.current, u.current = null), G(() => {
    v.current = e;
  }, [e, v]);
  const k = _((y) => S[y]?.data, [S]), A = B(i);
  i !== A.current && (A.current = i, i?.groups && (M.current = {
    colCount: i.groups.length,
    rowCounts: i.groups.map((y) => y.length)
  }));
  const $ = _(() => ({
    groups: n.map((y, P) => y.map((O) => ({
      ...O,
      width: E[`col-${P}`] ?? 100 / n.length,
      height: R[P]?.[O.id] ?? 100 / y.length,
      tabs: O.tabs.map((q) => S[q]).filter(Boolean)
    }))),
    activeTabMap: f
  }), [n, E, R, f, S]);
  G(() => {
    g?.($());
  }, [$, g]);
  const K = B("");
  G(() => {
    const y = JSON.stringify({
      groups: n.map((P) => P.map((O) => ({ id: O.id, tabs: O.tabs }))),
      activeTabMap: f
    });
    y !== K.current && (K.current = y, l?.($()));
  }, [n, f, l, $]);
  const te = _(() => {
    l?.($());
  }, [$, l]), Q = _((y, P, O) => {
    c(y, P, O, f, x, k);
  }, [c, f, x, k]);
  return {
    ...s,
    rememberPanel: z,
    placeAddedItem: W,
    commitPanelDrop: L,
    onPanelDrop: (y, P, O, q) => L(y, P, pe(O, q), q),
    colSizes: E,
    setColSizes: D,
    rowSizesMap: R,
    setRowSizesMap: C,
    isColChanged: T,
    isRowChanged: F,
    lastStructureRef: M,
    handleResizeEnd: te,
    handleRemoveItem: Q
  };
}
const le = "[data-panel-column][data-panel-row]", ce = "[data-panel-tab]", de = 'button, a, input, select, textarea, [role="button"]', Ce = 8;
function we(e) {
  const a = B(null), o = B(!1), i = (t) => {
    const { clientX: p, clientY: r, currentTarget: m } = t, h = m.ownerDocument.elementFromPoint(p, r), u = h?.closest(le);
    if (!u || !h || u.closest(".generic-panel-container") !== m) return null;
    const v = h.closest("[data-panel-tab-bar]") ?? void 0, c = { element: u, clientX: p, clientY: r, tabBar: v }, d = c.tabBar && h.closest(`${ce}, ${de}`) ? "center" : void 0;
    return { cIdx: Number(u.dataset.panelColumn), rIdx: Number(u.dataset.panelRow), point: c, zone: d };
  }, g = (t, p) => Math.hypot(t.clientX - p.x, t.clientY - p.y) >= Ce, l = (t) => {
    t.pointerId === a.current?.id && (a.current = null, e.handleDragEnd());
  };
  return {
    onPointerDownCapture(t) {
      if (t.pointerType !== "mouse" || t.button !== 0 || !t.isPrimary || (o.current = !1, !(t.target instanceof Element) || t.target.closest(de))) return;
      const p = t.target.closest(ce), r = p?.closest(le);
      !p || !r || r.closest(".generic-panel-container") !== t.currentTarget || (p.setPointerCapture(t.pointerId), a.current = { id: t.pointerId, x: t.clientX, y: t.clientY, dragging: !1 }, e.setDraggedPos({
        cIdx: Number(r.dataset.panelColumn),
        rIdx: Number(r.dataset.panelRow),
        iIdx: Number(p.dataset.panelTab)
      }));
    },
    onPointerMoveCapture(t) {
      const p = a.current;
      if (!p || p.id !== t.pointerId || !p.dragging && !g(t, p)) return;
      p.dragging = !0;
      const r = i(t);
      r ? e.previewPanelDrop(r.cIdx, r.rIdx, r.point, r.zone) : e.onPanelDragLeave();
    },
    onPointerUpCapture(t) {
      const p = a.current;
      if (!p || p.id !== t.pointerId) return;
      a.current = null, o.current = p.dragging || g(t, p);
      const r = o.current ? i(t) : null;
      r ? e.commitPanelDrop(r.cIdx, r.rIdx, r.point, r.zone) : e.handleDragEnd();
    },
    onPointerCancelCapture: l,
    onLostPointerCapture: l,
    onDragStartCapture(t) {
      a.current && (t.preventDefault(), t.stopPropagation());
    },
    onClickCapture(t) {
      o.current && (o.current = !1, t.preventDefault(), t.stopPropagation());
    }
  };
}
const Me = "div", re = ee.space.xs, ue = ({ direction: e }) => {
  const a = e === "horizontal";
  return /* @__PURE__ */ I(
    ve,
    {
      className: "panel-resize-handle",
      style: {
        height: a ? "12px" : void 0,
        // 터치 영역 확장
        width: a ? "100%" : "12px",
        margin: a ? "-4px 0" : "0 -4px",
        // 12px 터치 영역, 4px 분할 간격
        backgroundColor: "transparent",
        cursor: a ? "row-resize" : "col-resize",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1e3,
        // 탭 바(100)보다 확실히 높게 설정하여 터치/클릭 차단 방지
        outline: "none",
        touchAction: "none",
        // 리사이즈 중 브라우저 스크롤 방지
        pointerEvents: a ? "auto" : "none"
        // 열 구분선 뒤의 행 핸들도 문서 단위 히트 테스트에 포함한다.
      },
      children: /* @__PURE__ */ I(Me, { className: "panel-resize-handle-line", style: {
        height: a ? re : void 0,
        width: a ? "100%" : re,
        alignSelf: a ? void 0 : "stretch",
        marginTop: a ? void 0 : ee.radius.sm,
        borderRadius: ee.radius.md,
        pointerEvents: "none"
      } })
    }
  );
}, Pe = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='black'%20stroke-width='2.25'%20stroke-linecap='round'%3e%3cpath%20d='m6%206%2012%2012M18%206%206%2018'/%3e%3c/svg%3e", ze = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='black'%20stroke-width='2'%20stroke-linecap='round'%3e%3cpath%20d='M12%205v14M5%2012h14'/%3e%3c/svg%3e";
function Te() {
  const e = B(null), a = B(null);
  return be(() => {
    const o = e.current, i = a.current;
    if (!o || !i) return;
    const g = () => {
      const m = i.querySelector("[data-panel-tab-active]")?.getBoundingClientRect(), { left: h, right: u } = i.getBoundingClientRect();
      m && m.right > h && m.left < u ? o.style.setProperty("--panel-active-tab-left-offset", `${Math.max(0, m.left - h)}px`) : o.style.removeProperty("--panel-active-tab-left-offset");
    }, l = new ResizeObserver(g), t = () => {
      l.disconnect(), l.observe(i);
      for (const r of i.children) l.observe(r);
      g();
    }, p = new MutationObserver((r) => {
      r.some((m) => m.type === "childList") ? t() : g();
    });
    return p.observe(i, {
      childList: !0,
      subtree: !0,
      attributeFilter: ["data-panel-tab-active"]
    }), i.addEventListener("scroll", g, { passive: !0 }), t(), () => {
      i.removeEventListener("scroll", g), p.disconnect(), l.disconnect();
    };
  }, []), { panelRef: e, tabListRef: a };
}
function Le({ mode: e, children: a }) {
  const o = B(null), [i, g] = j({ left: !1, right: !1 });
  if (G(() => {
    if (e !== !0 && e !== "overflow-right") return;
    const t = o.current?.firstElementChild;
    if (!t) return;
    const p = () => {
      const u = t.scrollWidth - t.clientWidth, v = getComputedStyle(t).direction === "rtl", c = Math.abs(t.scrollLeft), d = v ? u - c > 1 : c > 1, s = v ? c > 1 : u - c > 1;
      g((n) => n.left === d && n.right === s ? n : { left: d, right: s });
    }, r = new ResizeObserver(p), m = () => {
      r.disconnect(), r.observe(t);
      for (const u of Array.from(t.children)) r.observe(u);
      p();
    }, h = new MutationObserver(m);
    return h.observe(t, { childList: !0 }), t.addEventListener("scroll", p, { passive: !0 }), m(), () => {
      t.removeEventListener("scroll", p), h.disconnect(), r.disconnect();
    };
  }, [e]), !e) return /* @__PURE__ */ I(fe, { children: a });
  const l = e === "always";
  return /* @__PURE__ */ Z("div", { ref: o, className: "panel-layout-tab-overflow", children: [
    a,
    (l || e === !0 && i.left) && /* @__PURE__ */ I("div", { className: "panel-layout-tab-fade is-left", "aria-hidden": "true" }),
    (l || e === "right" || i.right) && /* @__PURE__ */ I("div", { className: "panel-layout-tab-fade is-right", "aria-hidden": "true" })
  ] });
}
const X = "div";
function ke({
  labels: e,
  cIdx: a,
  rIdx: o,
  group: i,
  itemsMap: g,
  activeTabId: l,
  scrollable: t,
  onSelectTab: p,
  onInteract: r,
  onAddItem: m,
  addButtonStyle: h,
  fadeOverflowTabs: u,
  onRemoveItem: v,
  renderItem: c,
  renderTabLabel: d,
  dragOverPos: s,
  dropZone: n,
  insertionSlot: S,
  onPanelDragOver: f,
  onPanelDrop: x,
  onPanelDragLeave: N,
  onTabDragStart: U,
  onDragEnd: H
}) {
  const { panelRef: W, tabListRef: Y } = Te(), z = (b, E) => {
    b.preventDefault(), b.stopPropagation(), x(a, o, b, E);
  };
  return /* @__PURE__ */ Z(
    X,
    {
      ref: W,
      "data-panel-column": a,
      "data-panel-row": o,
      onClickCapture: r,
      style: {
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        backgroundColor: J.background,
        "--panel-corner-radius": `${ee.radius.md}px`,
        borderRadius: "var(--panel-corner-radius)",
        overflow: "hidden",
        position: "relative",
        minWidth: 0,
        minHeight: 0,
        boxSizing: "border-box",
        touchAction: t ? "auto" : "none"
      },
      onDragEnter: (b) => b.preventDefault(),
      onDragOver: (b) => {
        b.preventDefault(), f(a, o, b);
      },
      onDrop: z,
      onDragLeave: (b) => {
        (!(b.relatedTarget instanceof Node) || !b.currentTarget.contains(b.relatedTarget)) && N();
      },
      children: [
        /* @__PURE__ */ Z(
          X,
          {
            "data-panel-tab-bar": !0,
            style: {
              display: "flex",
              backgroundColor: J.background,
              zIndex: 100,
              minHeight: "32px",
              flexDirection: "row",
              WebkitTapHighlightColor: "transparent",
              // 모바일 터치 하이라이트 제거
              touchAction: "none",
              WebkitUserSelect: "none"
            },
            onDrop: (b) => z(b, "center"),
            onDragOver: (b) => {
              b.preventDefault(), b.stopPropagation(), f(a, o, b, "center");
            },
            children: [
              /* @__PURE__ */ I(Le, { mode: u, children: /* @__PURE__ */ I(
                X,
                {
                  ref: Y,
                  "data-panel-tab-list": !0,
                  style: {
                    display: "flex",
                    overflowX: "auto",
                    flex: 1,
                    width: 0,
                    minWidth: 0,
                    scrollbarWidth: "none",
                    flexDirection: "row",
                    WebkitOverflowScrolling: "touch",
                    // iOS 부드러운 스크롤
                    touchAction: "pan-x",
                    WebkitUserSelect: "none"
                  },
                  children: i.map((b, E) => {
                    const D = g[b];
                    if (!D) return null;
                    const R = l === b;
                    return /* @__PURE__ */ Z(
                      X,
                      {
                        "data-panel-tab": E,
                        "data-tab-insertion": S === E ? "before" : S === i.length && E === i.length - 1 ? "after" : void 0,
                        "data-panel-tab-active": R || void 0,
                        draggable: !0,
                        onDragStart: (C) => U(E, C),
                        onDragEnd: H,
                        onClick: () => p(b),
                        style: {
                          padding: "6px 12px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          backgroundColor: R ? J.box : "transparent",
                          borderTopLeftRadius: "var(--panel-corner-radius)",
                          borderTopRightRadius: "var(--panel-corner-radius)",
                          minWidth: "fit-content",
                          userSelect: "none",
                          transition: "all 0.1s",
                          opacity: R ? 1 : 0.6,
                          WebkitUserSelect: "none",
                          touchAction: "none"
                          // 폴리필이 터치 제스처를 캡처하여 드래그로 변환할 수 있도록 브라우저 기본 동작 차단
                        },
                        children: [
                          d ? d(D, R) : /* @__PURE__ */ I(
                            "span",
                            {
                              style: {
                                fontSize: "12px",
                                color: J.text,
                                fontWeight: "bold",
                                pointerEvents: "none",
                                // 글자 선택 방지
                                userSelect: "none",
                                WebkitUserSelect: "none",
                                msUserSelect: "none",
                                MozUserSelect: "none"
                              },
                              children: D.title ?? (D.name || b)
                            }
                          ),
                          /* @__PURE__ */ I(X, { className: "panel-layout-tab-action", children: /* @__PURE__ */ I(
                            "button",
                            {
                              type: "button",
                              "aria-label": e.close,
                              onClick: (C) => {
                                C.stopPropagation(), v(b);
                              },
                              className: "panel-layout-icon-button",
                              style: { display: "flex", alignItems: "center" },
                              children: /* @__PURE__ */ I("span", { "aria-hidden": "true", className: "panel-layout-asset-icon", style: {
                                width: 14,
                                height: 14,
                                "--icon-mask": `url("${Pe}")`
                              } })
                            }
                          ) })
                        ]
                      },
                      b
                    );
                  })
                }
              ) }),
              m && /* @__PURE__ */ I(
                "button",
                {
                  type: "button",
                  "aria-label": e.add,
                  onClick: (b) => {
                    b.stopPropagation(), m();
                  },
                  className: "panel-layout-icon-button",
                  style: {
                    flexShrink: 0,
                    padding: `0 ${ee.space.md}px`,
                    borderRadius: 0,
                    display: "flex",
                    alignItems: "center",
                    ...h
                  },
                  children: /* @__PURE__ */ I("span", { "aria-hidden": "true", className: "panel-layout-asset-icon", style: {
                    width: 16,
                    height: 16,
                    "--icon-mask": `url("${ze}")`
                  } })
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ Z(X, { style: {
          flex: 1,
          position: "relative",
          overflow: "hidden",
          backgroundColor: J.box,
          borderTopLeftRadius: "var(--panel-left-join-radius)",
          borderTopRightRadius: "var(--panel-corner-radius)"
        }, children: [
          i.map((b) => {
            const E = g[b];
            return !E || l !== b ? null : /* @__PURE__ */ I(ge.Fragment, { children: c(E, {
              onDragStart: () => {
              },
              onDragEnd: H
            }) }, b);
          }),
          s?.cIdx === a && s?.rIdx === o && n && /* @__PURE__ */ I(Ee, { zone: n })
        ] })
      ]
    }
  );
}
function Ee({ zone: e }) {
  const a = {
    position: "absolute",
    backgroundColor: J.primary,
    opacity: 0.2,
    zIndex: 100,
    pointerEvents: "none",
    transition: "all 0.15s ease-out"
  };
  switch (e) {
    case "left":
      return /* @__PURE__ */ I(X, { style: { ...a, top: 0, left: 0, bottom: 0, width: "50%" } });
    case "right":
      return /* @__PURE__ */ I(X, { style: { ...a, top: 0, right: 0, bottom: 0, width: "50%" } });
    case "top":
      return /* @__PURE__ */ I(X, { style: { ...a, top: 0, left: 0, right: 0, height: "50%" } });
    case "bottom":
      return /* @__PURE__ */ I(
        X,
        {
          style: { ...a, bottom: 0, left: 0, right: 0, height: "50%" }
        }
      );
    default:
      return /* @__PURE__ */ I(X, { style: { ...a, top: 0, left: 0, right: 0, bottom: 0 } });
  }
}
function Ae({
  item: e,
  id: a,
  onInit: o,
  onCleanup: i,
  deps: g = [],
  children: l
}) {
  return G(() => (o?.(e, a), () => i?.(e, a)), [a, ...g]), /* @__PURE__ */ I(fe, { children: l });
}
function Oe({
  cIdx: e,
  rIdx: a,
  row: o,
  layout: i,
  externalProps: g
}) {
  const {
    itemsMap: l,
    activeTabMap: t,
    setActiveTabMap: p,
    handleRemoveItem: r,
    placeAddedItem: m,
    rememberPanel: h,
    dragOverPos: u,
    dropZone: v,
    tabInsertion: c,
    onPanelDragOver: d,
    onPanelDrop: s,
    onPanelDragLeave: n,
    setDraggedPos: S,
    handleDragEnd: f
  } = i, {
    renderTabLabel: x,
    onAddItem: N,
    onItemInit: U,
    onItemCleanup: H,
    getItemDeps: W,
    renderItem: Y
  } = g;
  return /* @__PURE__ */ I(
    ke,
    {
      labels: { close: g.controlLabels?.close ?? "Close", add: g.controlLabels?.add ?? "Add tool" },
      cIdx: e,
      rIdx: a,
      group: o.tabs,
      itemsMap: l,
      activeTabId: t[o.id],
      addButtonStyle: g.addButtonStyle,
      fadeOverflowTabs: g.fadeOverflowTabs,
      onInteract: () => h(o.id),
      scrollable: !!l[t[o.id]] && g.scrollableItem?.(l[t[o.id]].data),
      onSelectTab: (z) => p((b) => ({ ...b, [o.id]: z })),
      onRemoveItem: (z) => r(z, o.id, o.tabs),
      renderTabLabel: (z, b) => {
        if (x) return x(z.data, b, z.id);
        const E = z.data;
        return /* @__PURE__ */ I("span", { style: { fontSize: "12px", color: J.text, fontWeight: "bold" }, children: E.title ?? E.name ?? z.id });
      },
      onAddItem: N ? async () => {
        const z = t[o.id], b = await N();
        b !== void 0 && m(b, o.id, z);
      } : void 0,
      renderItem: (z, b) => /* @__PURE__ */ I(
        Ae,
        {
          item: z.data,
          id: z.id,
          onInit: U,
          onCleanup: H,
          deps: W?.(z.data, z.id),
          children: Y(z.data, z.id, b)
        }
      ),
      dragOverPos: u,
      dropZone: v,
      insertionSlot: c?.cIdx === e && c.rIdx === a ? c.slot : void 0,
      onPanelDragOver: d,
      onPanelDrop: s,
      onPanelDragLeave: n,
      onTabDragStart: (z, b) => {
        b.dataTransfer.setData("text/plain", ""), S({ cIdx: e, rIdx: a, iIdx: z });
      },
      onDragEnd: f
    }
  );
}
const Be = "div";
function $e(e, a) {
  const o = Re(e, a), i = we(o), g = e.resizeLocked ?? !1, {
    groups: l,
    colSizes: t,
    setColSizes: p,
    rowSizesMap: r,
    handleResizeEnd: m,
    setRowSizesMap: h
  } = o, u = ne(() => {
    const c = {};
    return l.forEach((d, s) => {
      const n = `col-${s}`;
      c[n] = t[n] ?? 100 / l.length;
    }), c;
  }, [l, t]), v = ne(() => l.map((c, d) => {
    const s = {};
    return c.forEach((n) => {
      s[n.id] = r[d]?.[n.id] ?? 100 / c.length;
    }), s;
  }), [l, r]);
  return /* @__PURE__ */ I(Be, { className: "generic-panel-container", "data-resize-locked": g || void 0, ...i, style: { width: "100%", height: "100%", display: "flex", flexDirection: "column", flex: 1, overflow: "hidden", position: "relative", backgroundColor: J.background, boxSizing: "border-box", paddingInline: re, paddingBottom: re, ...e.style }, children: /* @__PURE__ */ I(
    se,
    {
      orientation: "horizontal",
      disabled: g,
      snapBehavior: "on-release",
      defaultLayout: u,
      className: "panel-column-group",
      style: { flex: 1, position: "relative" },
      onLayoutChange: p,
      onLayoutChanged: () => m(),
      children: l.flatMap((c, d) => {
        const s = [
          /* @__PURE__ */ I(
            ie,
            {
              id: `col-${d}`,
              minSize: 20,
              children: /* @__PURE__ */ I(
                se,
                {
                  orientation: "vertical",
                  defaultLayout: v[d],
                  onLayoutChange: (n) => h((S) => ({ ...S, [d]: n })),
                  onLayoutChanged: () => m(),
                  children: c.flatMap((n, S) => {
                    const f = [
                      /* @__PURE__ */ I(
                        ie,
                        {
                          id: n.id,
                          minSize: 15,
                          children: /* @__PURE__ */ I(
                            Oe,
                            {
                              cIdx: d,
                              rIdx: S,
                              row: n,
                              layout: o,
                              externalProps: e
                            }
                          )
                        },
                        n.id
                      )
                    ];
                    return S < c.length - 1 && f.push(
                      /* @__PURE__ */ I(
                        ue,
                        {
                          direction: "horizontal"
                        },
                        `sep-row-${n.id}`
                      )
                    ), f;
                  })
                },
                `v-group-${d}-${c.length}`
              )
            },
            `col-${d}`
          )
        ];
        return d < l.length - 1 && s.push(
          /* @__PURE__ */ I(
            ue,
            {
              direction: "vertical"
            },
            `sep-col-${d}`
          )
        ), s;
      })
    },
    `h-group-${l.length}`
  ) });
}
const He = me($e);
export {
  He as GenericPanelLayout
};
