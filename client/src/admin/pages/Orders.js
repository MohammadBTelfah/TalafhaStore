import React, { useCallback, useEffect, useMemo, useState } from "react";
import SearchRounded from "@mui/icons-material/SearchRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import { api, errMsg, imgUrl, money, fmtDate, STATUSES, statusLabel } from "../api";
import { Page, PageHeader, Loading, Empty, StatusBadge, ErrorBar, Drawer, useToast } from "../ui";

const PER_PAGE = 12;

const customerName = (o) => o?.user?.fullName || o?.user?.name || o?.user?.username || "Guest";
const itemCount = (o) => (o.items || []).reduce((a, it) => a + Number(it.quantity ?? it.qty ?? 1), 0);
const linePrice = (it) => Number(it.priceAtTime ?? it.product?.prodPrice ?? 0);

export default function Orders() {
  const toast = useToast();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(null);
  const [nextStatus, setNextStatus] = useState("pending");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/orders/admin/orders");
      setOrders(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(errMsg(e, "Couldn't load orders."));
      setOrders((o) => o || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { all: orders?.length || 0 };
    STATUSES.forEach((s) => (c[s] = 0));
    (orders || []).forEach((o) => {
      const s = String(o.status || "pending").toLowerCase();
      c[s] = (c[s] || 0) + 1;
    });
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (orders || [])
      .filter((o) => filter === "all" || String(o.status).toLowerCase() === filter)
      .filter(
        (o) =>
          !term ||
          customerName(o).toLowerCase().includes(term) ||
          String(o.user?.email || "").toLowerCase().includes(term) ||
          String(o._id).toLowerCase().includes(term)
      )
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, q, filter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const rows = filtered.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const revenue = (orders || []).filter((o) => o.status !== "cancelled").reduce((a, o) => a + Number(o.total || 0), 0);

  const openOrder = (o) => {
    setOpen(o);
    setNextStatus(String(o.status || "pending").toLowerCase());
  };

  const saveStatus = async () => {
    if (!open) return;
    setSaving(true);
    try {
      await api.patch(`/api/orders/admin/orders/${open._id}/status`, { status: nextStatus });
      setOrders((list) => list.map((o) => (o._id === open._id ? { ...o, status: nextStatus } : o)));
      setOpen((o) => ({ ...o, status: nextStatus }));
      toast(`Order marked ${statusLabel(nextStatus).toLowerCase()}`);
    } catch (e) {
      toast(errMsg(e, "Couldn't update the status."), "error");
    } finally {
      setSaving(false);
    }
  };

  if (!orders) return <Loading />;

  return (
    <Page>
      <PageHeader title="Orders" sub={`${counts.all} ${counts.all === 1 ? "order" : "orders"} · ${money(revenue)} excluding cancelled`}>
        <button className="a-btn" onClick={load}>
          <RefreshRounded /> Refresh
        </button>
      </PageHeader>

      <ErrorBar message={error} onRetry={load} />

      <section className="a-card">
        <div className="a-toolbar">
          <label className="a-search">
            <SearchRounded />
            <input
              className="a-input"
              placeholder="Search by customer, email or order ID"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              aria-label="Search orders"
            />
          </label>
          <div className="a-seg" role="tablist" aria-label="Filter by status">
            {["all", ...STATUSES].map((s) => (
              <button
                key={s}
                role="tab"
                aria-selected={filter === s}
                className={filter === s ? "on" : ""}
                onClick={() => {
                  setFilter(s);
                  setPage(0);
                }}
              >
                {s === "all" ? "All" : statusLabel(s)}
                <em>{counts[s] || 0}</em>
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <Empty title={orders.length ? "No orders match" : "No orders yet"} icon={<ReceiptLongOutlined />}>
            {orders.length ? "Try another search or status." : "New orders will appear here."}
          </Empty>
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th className="a-hide-sm">Placed</th>
                  <th className="a-hide-sm">Items</th>
                  <th>Status</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr
                    key={o._id}
                    className="clickable"
                    tabIndex={0}
                    onClick={() => openOrder(o)}
                    onKeyDown={(e) => e.key === "Enter" && openOrder(o)}
                  >
                    <td className="mono">#{String(o._id).slice(-6).toUpperCase()}</td>
                    <td>
                      <div className="a-cell-main">
                        <div style={{ minWidth: 0 }}>
                          <b>{customerName(o)}</b>
                          <small>{o.user?.email || "—"}</small>
                        </div>
                      </div>
                    </td>
                    <td className="a-hide-sm">{fmtDate(o.createdAt)}</td>
                    <td className="a-hide-sm">{itemCount(o)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="num">
                      <b>{money(o.total)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > PER_PAGE && (
          <div className="a-pager">
            <span>
              {page * PER_PAGE + 1}–{Math.min(filtered.length, (page + 1) * PER_PAGE)} of {filtered.length}
            </span>
            <div className="btns">
              <button className="a-btn a-btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <button className="a-btn a-btn-sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <Drawer
        open={!!open}
        title={open ? `Order #${String(open._id).slice(-6).toUpperCase()}` : ""}
        onClose={() => setOpen(null)}
        footer={
          open && (
            <>
              <select
                className="a-select"
                style={{ maxWidth: 200 }}
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                aria-label="New status"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel(s)}
                  </option>
                ))}
              </select>
              <button
                className="a-btn a-btn-primary"
                onClick={saveStatus}
                disabled={saving || nextStatus === String(open.status).toLowerCase()}
              >
                {saving ? "Saving…" : "Update status"}
              </button>
            </>
          )
        }
      >
        {open && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
              <StatusBadge status={open.status} />
              <span className="a-card-note">Placed {fmtDate(open.createdAt)}</span>
            </div>

            <div className="a-section-label">Customer</div>
            <dl className="a-dl">
              <dt>Name</dt>
              <dd>{customerName(open)}</dd>
              <dt>Email</dt>
              <dd>{open.user?.email || "—"}</dd>
              <dt>Phone</dt>
              <dd>{open.user?.phone || "—"}</dd>
              <dt>Ship to</dt>
              <dd>{open.shippingAddress || "—"}</dd>
              <dt>Payment</dt>
              <dd style={{ textTransform: "capitalize" }}>{open.paymentMethod || "cash"}</dd>
              {open.trackingNumber && (
                <>
                  <dt>Tracking</dt>
                  <dd>{open.trackingNumber}</dd>
                </>
              )}
            </dl>

            <div className="a-section-label">Items</div>
            <ol className="a-rank">
              {(open.items || []).map((it, i) => {
                const qty = Number(it.quantity ?? it.qty ?? 1);
                return (
                  <li key={i} style={{ gridTemplateColumns: "44px 1fr auto" }}>
                    <img className="a-thumb" src={imgUrl(it.product?.prodImage)} alt="" loading="lazy" />
                    <div style={{ minWidth: 0 }}>
                      <b>{it.product?.prodName || "Removed product"}</b>
                      <small>
                        {qty} × {money(linePrice(it))}
                      </small>
                    </div>
                    <span className="rev">{money(qty * linePrice(it))}</span>
                  </li>
                );
              })}
            </ol>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--a-line)", fontWeight: 700 }}>
              <span>Total</span>
              <span>{money(open.total)}</span>
            </div>
          </>
        )}
      </Drawer>
    </Page>
  );
}
