'use client';

import { Edit2, Plus, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency } from '@/lib/calculations';
import { usePosStore } from '@/lib/store';
import type { Category, Product, TaxClassification } from '@/lib/types';

export default function MenuSettingsPage() {
  const {
    activeRole,
    activeSettings,
    tenantCategories,
    tenantProducts,
    saveCategory,
    saveProduct,
    toggleProductAvailability,
  } = usePosStore();

  const currency = activeSettings?.currency ?? 'INR';
  const canEdit = activeRole === 'OWNER' || activeRole === 'ADMIN';

  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catActive, setCatActive] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);

  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('100');
  const [prodTaxType, setProdTaxType] = useState<TaxClassification>('GST_5');
  const [prodCustomTax, setProdCustomTax] = useState('0');
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodActive, setProdActive] = useState(true);
  const [prodError, setProdError] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenantProducts.filter((p) => {
      if (selectedCat !== 'ALL' && p.categoryId !== selectedCat) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, selectedCat, tenantProducts]);

  if (!canEdit) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h1 className="text-lg font-semibold">Restricted Access</h1>
        <p className="mt-1 text-sm">
          Only Restaurant Owner or Admin accounts can modify menu categories,
          prices, and tax classifications.
        </p>
      </section>
    );
  }

  function openCategoryModal(category?: Category) {
    setCatError(null);
    if (category) {
      setEditingCat(category);
      setCatName(category.name);
      setCatActive(category.isActive);
    } else {
      setEditingCat(null);
      setCatName('');
      setCatActive(true);
    }
    setCatModalOpen(true);
  }

  function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    const res = saveCategory({
      id: editingCat?.id,
      name: catName,
      isActive: catActive,
    });
    if (!res.ok) {
      setCatError(res.error ?? 'Could not save category');
      return;
    }
    setCatModalOpen(false);
  }

  function openProductModal(product?: Product) {
    setProdError(null);
    if (product) {
      setEditingProd(product);
      setProdName(product.name);
      setProdCategoryId(product.categoryId);
      setProdDesc(product.description ?? '');
      setProdPrice(String(product.price));
      setProdTaxType(product.taxType);
      setProdCustomTax(String(product.taxRate));
      setProdAvailable(product.isAvailable);
      setProdActive(product.isActive);
    } else {
      setEditingProd(null);
      setProdName('');
      setProdCategoryId(tenantCategories[0]?.id ?? '');
      setProdDesc('');
      setProdPrice('150');
      setProdTaxType('GST_5');
      setProdCustomTax('5');
      setProdAvailable(true);
      setProdActive(true);
    }
    setProdModalOpen(true);
  }

  function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    if (!prodCategoryId) {
      setProdError('Create or select a category first.');
      return;
    }
    const res = saveProduct({
      id: editingProd?.id,
      categoryId: prodCategoryId,
      name: prodName,
      description: prodDesc,
      price: Number(prodPrice) || 0,
      taxType: prodTaxType,
      customTaxRate: Number(prodCustomTax) || 0,
      isAvailable: prodAvailable,
      isActive: prodActive,
    });
    if (!res.ok) {
      setProdError(res.error ?? 'Could not save product');
      return;
    }
    setProdModalOpen(false);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Menu Settings</h1>
          <p className="text-sm text-slate-600">
            Manage categories, dishes, pricing, GST rates, and live item
            availability. Note: editing prices never alters historical invoices.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openCategoryModal()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white/85 px-3.5 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-50"
          >
            <Plus className="h-4 w-4" /> Add Category
          </button>
          <button
            type="button"
            onClick={() => openProductModal()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:from-rose-700 hover:to-red-800"
          >
            <Plus className="h-4 w-4" /> Add Item
          </button>
        </div>
      </div>

      {/* Categories strip */}
      <div className="glass-card rounded-2xl p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Categories
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('ALL')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              selectedCat === 'ALL'
                ? 'border-rose-600 bg-gradient-to-r from-rose-600 to-red-700 text-white'
                : 'border-rose-200/80 bg-white/80 text-slate-700 hover:bg-rose-50'
            }`}
          >
            All ({tenantProducts.length})
          </button>
          {tenantCategories.map((cat) => (
            <div key={cat.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`rounded-l-xl border px-3 py-1.5 text-xs font-semibold ${
                  selectedCat === cat.id
                    ? 'border-rose-600 bg-gradient-to-r from-rose-600 to-red-700 text-white'
                    : 'border-rose-200/80 bg-white/80 text-slate-700 hover:bg-rose-50'
                }`}
              >
                {cat.name}
                {!cat.isActive ? ' (Hidden)' : ''}
              </button>
              <button
                type="button"
                onClick={() => openCategoryModal(cat)}
                title={`Edit ${cat.name}`}
                className="rounded-r-lg border border-l-0 border-slate-200 bg-slate-50 px-2 py-1.5 text-slate-500 hover:bg-slate-100"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Products search + table */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm"
          />
        </div>

        <div className="space-y-3 md:hidden">
          {filteredProducts.map((product) => {
            const category = tenantCategories.find(
              (c) => c.id === product.categoryId,
            );
            return (
              <div
                key={product.id}
                className={`rounded-xl border border-slate-200 bg-white p-4 shadow-xs ${
                  !product.isActive ? 'opacity-55' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {category?.name ?? '—'} • {product.taxRate}% (
                      {product.taxType})
                    </p>
                  </div>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(product.price, currency)}
                  </span>
                </div>
                {product.description && (
                  <p className="mt-1 text-xs text-slate-500">
                    {product.description}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleProductAvailability(product.id)}
                  >
                    <Badge tone={product.isAvailable ? 'emerald' : 'rose'}>
                      {product.isAvailable ? 'Available' : 'Out of Stock'}
                    </Badge>
                  </button>
                  <button
                    type="button"
                    onClick={() => openProductModal(product)}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    Edit
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 text-right font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Tax</th>
                  <th className="px-4 py-3 font-semibold">Availability</th>
                  <th className="px-4 py-3 text-right font-semibold">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const category = tenantCategories.find(
                    (c) => c.id === product.categoryId,
                  );
                  return (
                    <tr
                      key={product.id}
                      className={!product.isActive ? 'opacity-55' : ''}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {product.name}
                        </p>
                        {product.description && (
                          <p className="text-xs text-slate-500">
                            {product.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {category?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {formatCurrency(product.price, currency)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {product.taxRate}% ({product.taxType})
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleProductAvailability(product.id)}
                        >
                          <Badge
                            tone={product.isAvailable ? 'emerald' : 'rose'}
                          >
                            {product.isAvailable ? 'Available' : 'Out of Stock'}
                          </Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openProductModal(product)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Category Modal */}
      <Modal
        open={catModalOpen}
        title={editingCat ? 'Edit Category' : 'Add Category'}
        onClose={() => setCatModalOpen(false)}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Category Name
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Starters"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={catActive}
              onChange={(e) => setCatActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Visible in POS menu
          </label>
          {catError && (
            <p className="text-xs font-medium text-rose-600">{catError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      {/* Product Modal */}
      <Modal
        open={prodModalOpen}
        title={editingProd ? 'Edit Menu Item' : 'Add Menu Item'}
        onClose={() => setProdModalOpen(false)}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Item Name
              </label>
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Category
              </label>
              <select
                value={prodCategoryId}
                onChange={(e) => setProdCategoryId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {tenantCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Description (Optional)
            </label>
            <input
              type="text"
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Price ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Tax Class
              </label>
              <select
                value={prodTaxType}
                onChange={(e) =>
                  setProdTaxType(e.target.value as TaxClassification)
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="GST_5">GST 5%</option>
                <option value="GST_12">GST 12%</option>
                <option value="GST_18">GST 18%</option>
                <option value="EXEMPT">Exempt (0%)</option>
                <option value="CUSTOM">Custom %</option>
              </select>
            </div>
            {prodTaxType === 'CUSTOM' && (
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Custom Rate %
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={prodCustomTax}
                  onChange={(e) => setProdCustomTax(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={prodAvailable}
                onChange={(e) => setProdAvailable(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              In Stock / Available
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={prodActive}
                onChange={(e) => setProdActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Active item
            </label>
          </div>

          {prodError && (
            <p className="text-xs font-medium text-rose-600">{prodError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setProdModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Save Item
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
