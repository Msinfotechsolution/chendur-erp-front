import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import api, { apiErrorMessage, openPdf } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import {
  ArrowLeft,
  Save,
  Printer,
  Scale,
  FlaskConical,
  Calculator,
  Receipt,
  FileText,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Eye,
  Percent,
  Truck,
  Building2,
  Coins,
} from 'lucide-react'
import { Autocomplete, PageSpinner, SettlementBillModal } from '../../components'
import { today, extractList } from '../../utils/helpers'

export default function SettlementForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const { branchId } = useAuth()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [branchesList, setBranchesList] = useState([])
  const [vendorsList, setVendorsList] = useState([])
  const [productsList, setProductsList] = useState([])
  const [invoicesList, setInvoicesList] = useState([])
  const [errors, setErrors] = useState({})

  // Multiple products list
  const [items, setItems] = useState([
    {
      product_id: '',
      lot_number: '',
      net_weight_mt: '',
      jute_bag: '',
      pp_bag: '',
      final_weight_mt: '',
      oil_content: '',
      ffa: 'PASS',
      ss: 'PASS',
      fibre: 'PASS',
      moisture: 'PASS',
      contract_unit_rate: '',
      final_unit_rate: '',
      bag_amount: '',
      remarks: '',
    },
  ])

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        product_id: '',
        lot_number: '',
        net_weight_mt: '',
        jute_bag: '',
        pp_bag: '',
        final_weight_mt: '',
        oil_content: '',
        ffa: 'PASS',
        ss: 'PASS',
        fibre: 'PASS',
        moisture: 'PASS',
        contract_unit_rate: '',
        final_unit_rate: '',
        bag_amount: '',
        remarks: '',
      },
    ])
  }

  const handleRemoveItem = (index) => {
    if (items.length <= 1) {
      toast.error('At least one product item is required')
      return
    }
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: value }
      return copy
    })
  }

  const [formData, setFormData] = useState({
    settlement_type: 'single', // 'single' or 'multiple'
    settlement_number: '',
    settlement_date: today(),
    branch_id: branchId || '',
    vendor_id: '',
    product_id: '',
    invoice_id: '',
    po_number: '',
    lot_number: '',
    bill_number: '',
    bill_date: '',
    vehicle_number: '',

    // Weights
    net_weight_mt: '',
    jute_bag: '',
    pp_bag: '',
    final_weight_mt: '',

    // QC Tests
    oil_content: '',
    ffa: 'PASS',
    ss: 'PASS',
    fibre: 'PASS',
    moisture: 'PASS',
    iv: '',
    calcium: '',
    protein: '',

    // Rates & Rate Basis
    rate_basis: 'per_10kg', // 'per_10kg', 'per_kg', 'per_mt'
    contract_unit_rate: '',
    final_unit_rate: '',

    // Charges
    bag_amount: '',
    loading_charges: '',
    unloading_charges: '',
    tds_rate: '', // Percentage input (e.g. 0.10 for 0.1% TDS)
    tds: '',      // Computed or manual TDS amount in ₹
    advance_paid: '',
    lorry_freight: '',
    other_charges: '',

    // Original Invoice & Rebate
    original_invoice_value: '',
    manual_adjustment: '',
    manual_adjustment_reason: '',

    // Taxes
    is_interstate: false,
    cgst_rate: 2.5,
    sgst_rate: 2.5,
    igst_rate: 5.0,

    remarks: '',
  })

  // Live calculation output state
  const [calc, setCalc] = useState({
    final_weight_mt: 0,
    final_weight_kg: 0,
    oil_quantity_kg: 0,
    bran_value: 0,
    rebate_amount: 0,
    subtotal_amount: 0,
    cgst_amount: 0,
    sgst_amount: 0,
    igst_amount: 0,
    total_amount: 0,
    net_payable: 0,
    debit_note: {
      taxable_amount: 0,
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: 0,
      total_amount: 0,
    },
  })

  const selectedVendor = useMemo(
    () => vendorsList.find((v) => String(v.id) === String(formData.vendor_id)),
    [vendorsList, formData.vendor_id]
  )
  const selectedBranch = useMemo(
    () => branchesList.find((b) => String(b.id) === String(formData.branch_id)),
    [branchesList, formData.branch_id]
  )
  const selectedProduct = useMemo(
    () => productsList.find((p) => String(p.id) === String(formData.product_id)),
    [productsList, formData.product_id]
  )

  const previewSettlement = useMemo(
    () => ({
      ...formData,
      id: id || 0,
      ...calc,
      settlement_type: formData.settlement_type,
      items: formData.settlement_type === 'multiple'
        ? items.map((it) => ({
            ...it,
            product: productsList.find((p) => String(p.id) === String(it.product_id)) || null,
          }))
        : [],
      vendor: selectedVendor || {
        vendor_name: 'SRI RAM AGRO',
        address: 'ARIYALUR, Tamil Nadu',
        city: 'ARIYALUR',
        state: 'Tamil Nadu',
        pincode: '621704',
        gstin: '33BWLPR6363A3ZN',
      },
      branch: selectedBranch || { branch_name: 'Head Office' },
      product: selectedProduct || { product_name: 'BOILED BRAN' },
      debit_notes: [
        {
          debit_note_number: `DN/${(formData.settlement_number || '1019').replace(/\D/g, '') || '1019'}/26-27`,
          taxable_amount: calc.rebate_amount || 0,
          total_amount: calc.debit_note?.total_amount || 0,
          date: formData.settlement_date,
        },
      ],
    }),
    [formData, calc, selectedVendor, selectedBranch, selectedProduct, items, productsList, id]
  )

  // Load masters
  useEffect(() => {
    const loadMasters = async () => {
      setLoading(true)
      try {
        const [bRes, vRes, pRes] = await Promise.all([
          api.get('/branches?all=true').catch(() => ({ data: { data: [] } })),
          api.get('/vendors?all=true').catch(() => ({ data: { data: [] } })),
          api.get('/products?all=true').catch(() => ({ data: { data: [] } })),
        ])
        const bList = extractList(bRes)
        const vList = extractList(vRes)
        const pList = extractList(pRes)

        setBranchesList(bList)
        setVendorsList(vList)
        setProductsList(pList)

        const defBranch = branchId || (bList.length > 0 ? bList[0].id : '')
        if (!isEdit && defBranch && !formData.branch_id) {
          setFormData((prev) => ({ ...prev, branch_id: prev.branch_id || defBranch }))
        }
      } catch (err) {
        console.error(err)
        toast.error('Failed to load master configuration')
      } finally {
        setLoading(false)
      }
    }
    loadMasters()
  }, [])

  // Load settlement if edit mode
  useEffect(() => {
    if (isEdit && id) {
      const loadSettlement = async () => {
        try {
          const res = await api.get(`/settlements/${id}`)
          const s = res.data?.data
          if (s) {
            setFormData({
              settlement_type: s.settlement_type || 'single',
              settlement_number: s.settlement_number || '',
              settlement_date: s.settlement_date ? s.settlement_date.split('T')[0] : today(),
              branch_id: s.branch_id || '',
              vendor_id: s.vendor_id || '',
              product_id: s.product_id || '',
              invoice_id: s.invoice_id || '',
              po_number: s.po_number || '',
              lot_number: s.lot_number || '',
              bill_number: s.bill_number || '',
              bill_date: s.bill_date ? s.bill_date.split('T')[0] : '',
              vehicle_number: s.vehicle_number || '',

              net_weight_mt: s.net_weight_mt ? parseFloat(s.net_weight_mt) : '',
              jute_bag: s.jute_bag ? parseFloat(s.jute_bag) : '',
              pp_bag: s.pp_bag ? parseFloat(s.pp_bag) : '',
              final_weight_mt: s.final_weight_mt ? parseFloat(s.final_weight_mt) : '',

              oil_content: s.oil_content ? parseFloat(s.oil_content) : '',
              ffa: s.ffa || 'PASS',
              ss: s.ss || 'PASS',
              fibre: s.fibre || 'PASS',
              moisture: s.moisture || 'PASS',
              iv: s.iv !== null && s.iv !== undefined && s.iv !== '' ? s.iv : '',
              calcium: s.calcium !== null && s.calcium !== undefined && s.calcium !== '' ? s.calcium : '',
              protein: s.protein !== null && s.protein !== undefined && s.protein !== '' ? s.protein : '',

              rate_basis: s.rate_basis || (parseFloat(s.final_unit_rate) >= 500 ? 'per_10kg' : 'per_kg'),
              contract_unit_rate: s.contract_unit_rate ? parseFloat(s.contract_unit_rate) : '',
              final_unit_rate: s.final_unit_rate ? parseFloat(s.final_unit_rate) : '',

              bag_amount: s.bag_amount ? parseFloat(s.bag_amount) : '',
              loading_charges: s.loading_charges ? parseFloat(s.loading_charges) : '',
              unloading_charges: s.unloading_charges ? parseFloat(s.unloading_charges) : '',
              tds_rate: s.tds_rate ? parseFloat(s.tds_rate) : '',
              tds: s.tds ? parseFloat(s.tds) : '',
              advance_paid: s.advance_paid ? parseFloat(s.advance_paid) : '',
              lorry_freight: s.lorry_freight ? parseFloat(s.lorry_freight) : '',
              other_charges: s.other_charges ? parseFloat(s.other_charges) : '',

              original_invoice_value: s.original_invoice_value ? parseFloat(s.original_invoice_value) : '',
              manual_adjustment: s.manual_adjustment ? parseFloat(s.manual_adjustment) : '',
              manual_adjustment_reason: s.manual_adjustment_reason || '',

              is_interstate: Boolean(s.is_interstate),
              cgst_rate: parseFloat(s.cgst_rate) || 2.5,
              sgst_rate: parseFloat(s.sgst_rate) || 2.5,
              igst_rate: parseFloat(s.igst_rate) || 5.0,

              remarks: s.remarks || '',
            })

            if (s.settlement_type === 'multiple' && Array.isArray(s.items) && s.items.length > 0) {
              setItems(
                s.items.map((it) => ({
                  product_id: it.product_id || '',
                  lot_number: it.lot_number || '',
                  net_weight_mt: it.net_weight_mt !== null ? parseFloat(it.net_weight_mt) : '',
                  jute_bag: it.jute_bag !== null ? parseFloat(it.jute_bag) : '',
                  pp_bag: it.pp_bag !== null ? parseFloat(it.pp_bag) : '',
                  final_weight_mt: it.final_weight_mt !== null ? parseFloat(it.final_weight_mt) : '',
                  oil_content: it.oil_content !== null ? parseFloat(it.oil_content) : '',
                  ffa: it.ffa || 'PASS',
                  ss: it.ss || 'PASS',
                  fibre: it.fibre || 'PASS',
                  moisture: it.moisture || 'PASS',
                  contract_unit_rate: it.contract_unit_rate !== null ? parseFloat(it.contract_unit_rate) : '',
                  final_unit_rate: it.final_unit_rate !== null ? parseFloat(it.final_unit_rate) : '',
                  bag_amount: it.bag_amount !== null ? parseFloat(it.bag_amount) : '',
                  remarks: it.remarks || '',
                }))
              )
            }
          }
        } catch (err) {
          toast.error('Failed to load settlement details')
          navigate('/panel/settlements')
        }
      }
      loadSettlement()
    }
  }, [id, isEdit])

  // Instant calculation effect with exact Agro Industry math
  useEffect(() => {
    let finalWeightMt = 0
    let finalWeightKg = 0
    let oilContent = 0
    let oilQtyKg = 0
    let branValue = 0
    let bagAmount = 0

    if (formData.settlement_type === 'multiple') {
      let sumFinalMt = 0
      let sumOilQty = 0
      let sumBran = 0
      let sumBag = 0

      items.forEach((it) => {
        const iNet = parseFloat(it.net_weight_mt) || 0
        const iJute = parseFloat(it.jute_bag) || 0
        const iPp = parseFloat(it.pp_bag) || 0
        const iAutoFinal = Math.max(0, iNet - (iJute + iPp))
        const iFinalMt = it.final_weight_mt !== '' && it.final_weight_mt !== undefined && parseFloat(it.final_weight_mt) > 0
          ? parseFloat(it.final_weight_mt)
          : iAutoFinal
        const iFinalKg = iFinalMt * 1000

        const iOil = parseFloat(it.oil_content) || 0
        const iRate = parseFloat(it.final_unit_rate) || 0
        const iOilQty = (iFinalKg * iOil) / 100.0
        const iBranVal = Number((iFinalMt * iRate * iOil).toFixed(2))
        const iBag = parseFloat(it.bag_amount) || 0

        sumFinalMt += iFinalMt
        sumOilQty += iOilQty
        sumBran += iBranVal
        sumBag += iBag
      })

      finalWeightMt = Number(sumFinalMt.toFixed(3))
      finalWeightKg = finalWeightMt * 1000
      oilQtyKg = Number(sumOilQty.toFixed(3))
      branValue = Number(sumBran.toFixed(2))
      bagAmount = Number(sumBag.toFixed(2))
      oilContent = finalWeightMt > 0 ? Number((oilQtyKg / (finalWeightMt * 10)).toFixed(2)) : 0
    } else {
      // 1. Calculate final weight MT
      const netWeight = parseFloat(formData.net_weight_mt) || 0
      const juteBag = parseFloat(formData.jute_bag) || 0
      const ppBag = parseFloat(formData.pp_bag) || 0
      const autoFinalWeightMt = Math.max(0, netWeight - (juteBag + ppBag))
      finalWeightMt = (formData.final_weight_mt !== '' && formData.final_weight_mt !== undefined && parseFloat(formData.final_weight_mt) > 0)
        ? parseFloat(formData.final_weight_mt)
        : autoFinalWeightMt
      finalWeightKg = finalWeightMt * 1000

      // 2. Oil & Bran Value Calculation: Final Weight (MT) × Final Rate × Oil Content
      oilContent = parseFloat(formData.oil_content) || 0
      const finalRate = parseFloat(formData.final_unit_rate) || 0
      oilQtyKg = (finalWeightKg * oilContent) / 100.0

      // Formula: Final Weight (MT) × Final Rate × Oil Content
      const rawBranValue = finalWeightMt * finalRate * oilContent
      branValue = Number(rawBranValue.toFixed(2))
      bagAmount = parseFloat(formData.bag_amount) || 0
    }
    const loading = parseFloat(formData.loading_charges) || 0
    const unloading = parseFloat(formData.unloading_charges) || 0
    
    const tdsRate = parseFloat(formData.tds_rate) || 0
    const computedTds = tdsRate > 0 ? Number(((branValue * tdsRate) / 100.0).toFixed(2)) : (parseFloat(formData.tds) || 0)
    const tds = computedTds

    const adv = parseFloat(formData.advance_paid) || 0
    const freight = parseFloat(formData.lorry_freight) || 0
    const other = parseFloat(formData.other_charges) || 0
    const manualAdj = parseFloat(formData.manual_adjustment) || 0

    // 4. Note Calculation (Debit Note or Credit Note)
    const originalInvoice = parseFloat(formData.original_invoice_value) || 0
    let noteType = 'debit'
    let noteAmount = 0

    if (originalInvoice > 0) {
      const diff = (originalInvoice - branValue) + manualAdj
      if (diff >= 0) {
        noteType = 'debit'
        noteAmount = Number(diff.toFixed(2))
      } else {
        noteType = 'credit'
        noteAmount = Number(Math.abs(diff).toFixed(2))
      }
    } else if (manualAdj !== 0) {
      if (manualAdj >= 0) {
        noteType = 'debit'
        noteAmount = Number(manualAdj.toFixed(2))
      } else {
        noteType = 'credit'
        noteAmount = Number(Math.abs(manualAdj).toFixed(2))
      }
    }

    // 5. GST Calculation (Goods Taxable Base = Bran Value + Bag Amount)
    const taxableBase = Number(Math.max(0, branValue + bagAmount).toFixed(2))
    let cgst = 0
    let sgst = 0
    let igst = 0

    if (formData.is_interstate) {
      const igstRate = parseFloat(formData.igst_rate) || 0
      igst = Number(((taxableBase * igstRate) / 100.0).toFixed(2))
    } else {
      const cgstRate = parseFloat(formData.cgst_rate) || 0
      const sgstRate = parseFloat(formData.sgst_rate) || 0
      cgst = Number(((taxableBase * cgstRate) / 100.0).toFixed(2))
      sgst = Number(((taxableBase * sgstRate) / 100.0).toFixed(2))
    }

    const totalGst = Number((cgst + sgst + igst).toFixed(2))
    const subtotalAmount = Number((taxableBase + totalGst).toFixed(2))
    const totalAmount = subtotalAmount
    const netPayable = Number((subtotalAmount + loading - unloading - tds - adv - freight + other).toFixed(2))

    // Note on Rebate / Bonus (Auto calculation)
    let dnCgst = 0
    let dnSgst = 0
    let dnIgst = 0
    if (noteAmount > 0) {
      if (formData.is_interstate) {
        dnIgst = Number(((noteAmount * (parseFloat(formData.igst_rate) || 5.0)) / 100.0).toFixed(2))
      } else {
        dnCgst = Number(((noteAmount * (parseFloat(formData.cgst_rate) || 2.5)) / 100.0).toFixed(2))
        dnSgst = Number(((noteAmount * (parseFloat(formData.sgst_rate) || 2.5)) / 100.0).toFixed(2))
      }
    }
    const dnTotal = Number((noteAmount + dnCgst + dnSgst + dnIgst).toFixed(2))

    setCalc({
      final_weight_mt: finalWeightMt,
      final_weight_kg: finalWeightKg,
      oil_quantity_kg: oilQtyKg,
      bran_value: branValue,
      rebate_amount: noteAmount,
      note_type: noteType,
      note_amount: noteAmount,
      subtotal_amount: taxableBase,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      total_amount: totalAmount,
      net_payable: netPayable,
      tds_amount: tds,
      debit_note: {
        transaction_type: noteType,
        taxable_amount: noteAmount,
        cgst_amount: dnCgst,
        sgst_amount: dnSgst,
        igst_amount: dnIgst,
        total_amount: dnTotal,
      },
    })
  }, [
    formData.settlement_type,
    formData.net_weight_mt,
    formData.jute_bag,
    formData.pp_bag,
    formData.final_weight_mt,
    formData.oil_content,
    formData.final_unit_rate,
    formData.rate_basis,
    formData.bag_amount,
    formData.loading_charges,
    formData.unloading_charges,
    formData.tds_rate,
    formData.tds,
    formData.advance_paid,
    formData.lorry_freight,
    formData.other_charges,
    formData.original_invoice_value,
    formData.manual_adjustment,
    formData.is_interstate,
    formData.cgst_rate,
    formData.sgst_rate,
    formData.igst_rate,
    items,
  ])

  const handleVendorSelect = async (vendor) => {
    if (vendor) {
      setFormData((prev) => ({
        ...prev,
        vendor_id: vendor.id,
        is_interstate: vendor.state && vendor.state.toLowerCase() !== 'tamil nadu',
      }))
      // Fetch vendor's open invoices
      try {
        const res = await api.get('/invoices', {
          params: { vendor_id: vendor.id, per_page: 15 },
        })
        setInvoicesList(extractList(res))
      } catch (err) {
        console.error(err)
        setInvoicesList([])
      }
    }
  }

  const handleInvoiceSelect = (inv) => {
    if (inv) {
      setFormData((prev) => ({
        ...prev,
        invoice_id: inv.id,
        bill_number: inv.invoice_number,
        bill_date: inv.invoice_date ? inv.invoice_date.split('T')[0] : '',
        lot_number: inv.lot_number || prev.lot_number,
        vehicle_number: inv.vehicle_number || prev.vehicle_number,
        net_weight_mt: parseFloat(inv.net_weight_mt) || prev.net_weight_mt,
        contract_unit_rate: prev.contract_unit_rate || parseFloat(inv.rate) || '',
        final_unit_rate: prev.final_unit_rate || parseFloat(inv.rate) || prev.contract_unit_rate,
        original_invoice_value: parseFloat(inv.taxable_amount) || prev.original_invoice_value,
        product_id: inv.product_id || prev.product_id,
      }))
    }
  }

  const handleProductSelect = (prod) => {
    if (prod) {
      setFormData((prev) => ({
        ...prev,
        product_id: prod.id,
        contract_unit_rate: prev.contract_unit_rate || parseFloat(prod.default_rate) || 0,
        final_unit_rate: prev.final_unit_rate || parseFloat(prod.default_rate) || 0,
        cgst_rate: parseFloat(prod.default_cgst) || 2.5,
        sgst_rate: parseFloat(prod.default_sgst) || 2.5,
        igst_rate: parseFloat(prod.default_igst) || 5.0,
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})

    // Client-side validation (Settlements are company-level, branch is auto-resolved)
    const activeBranchId = formData.branch_id || branchId || (branchesList[0]?.id) || null
    const validationErrors = {}
    if (!formData.vendor_id) validationErrors.vendor_id = ['Vendor is required']
    if (!formData.settlement_date) validationErrors.settlement_date = ['Settlement date is required']

    if (formData.settlement_type === 'multiple') {
      if (!items || items.length === 0) {
        validationErrors.items = ['At least one product item is required']
      } else {
        items.forEach((it, idx) => {
          if (!it.net_weight_mt || Number(it.net_weight_mt) <= 0) {
            validationErrors[`items.${idx}.net_weight_mt`] = [`Item #${idx + 1}: Net weight must be > 0`]
          }
          if (it.oil_content === undefined || it.oil_content === '' || Number(it.oil_content) < 0) {
            validationErrors[`items.${idx}.oil_content`] = [`Item #${idx + 1}: Oil content (%) is required`]
          }
          if (!it.final_unit_rate || Number(it.final_unit_rate) <= 0) {
            validationErrors[`items.${idx}.final_unit_rate`] = [`Item #${idx + 1}: Final unit rate is required`]
          }
        })
      }
    } else {
      if (!formData.net_weight_mt || Number(formData.net_weight_mt) <= 0) validationErrors.net_weight_mt = ['Net weight must be greater than 0']
      if (formData.oil_content === undefined || formData.oil_content === '' || Number(formData.oil_content) < 0) validationErrors.oil_content = ['Oil content (%) is required']
      if (!formData.final_unit_rate || Number(formData.final_unit_rate) <= 0) validationErrors.final_unit_rate = ['Final unit rate is required']
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      const firstError = Object.values(validationErrors)[0][0]
      toast.error(firstError || 'Please check required fields')
      return
    }

    setSaving(true)

    const payload = {
      ...formData,
      settlement_type: formData.settlement_type,
      items: formData.settlement_type === 'multiple'
        ? items.map((it, idx) => ({
            product_id: it.product_id || undefined,
            lot_number: it.lot_number || undefined,
            net_weight_mt: parseFloat(it.net_weight_mt) || 0,
            jute_bag: parseFloat(it.jute_bag) || 0,
            pp_bag: parseFloat(it.pp_bag) || 0,
            final_weight_mt: parseFloat(it.final_weight_mt) || (parseFloat(it.net_weight_mt) || 0),
            oil_content: parseFloat(it.oil_content) || 0,
            ffa: it.ffa || 'PASS',
            ss: it.ss || 'PASS',
            fibre: it.fibre || 'PASS',
            moisture: it.moisture || 'PASS',
            contract_unit_rate: parseFloat(it.contract_unit_rate) || 0,
            final_unit_rate: parseFloat(it.final_unit_rate) || 0,
            bag_amount: parseFloat(it.bag_amount) || 0,
            remarks: it.remarks || undefined,
            sort_order: idx + 1,
          }))
        : undefined,
      branch_id: activeBranchId || undefined,
      net_weight_mt: parseFloat(formData.net_weight_mt) || 0,
      jute_bag: parseFloat(formData.jute_bag) || 0,
      pp_bag: parseFloat(formData.pp_bag) || 0,
      final_weight_mt: calc.final_weight_mt,
      final_weight_kg: calc.final_weight_kg,
      oil_content: parseFloat(formData.oil_content) || 0,
      contract_unit_rate: parseFloat(formData.contract_unit_rate) || 0,
      final_unit_rate: parseFloat(formData.final_unit_rate) || 0,
      bag_amount: parseFloat(formData.bag_amount) || 0,
      loading_charges: parseFloat(formData.loading_charges) || 0,
      unloading_charges: parseFloat(formData.unloading_charges) || 0,
      tds_rate: parseFloat(formData.tds_rate) || 0,
      tds: calc.tds_amount ?? (parseFloat(formData.tds) || 0),
      advance_paid: parseFloat(formData.advance_paid) || 0,
      lorry_freight: parseFloat(formData.lorry_freight) || 0,
      other_charges: parseFloat(formData.other_charges) || 0,
      original_invoice_value: parseFloat(formData.original_invoice_value) || 0,
      manual_adjustment: parseFloat(formData.manual_adjustment) || 0,
      oil_quantity_kg: calc.oil_quantity_kg,
      bran_value: calc.bran_value,
      rebate_amount: calc.rebate_amount,
      note_type: calc.note_type,
      subtotal_amount: calc.subtotal_amount,
      cgst_amount: calc.cgst_amount,
      sgst_amount: calc.sgst_amount,
      igst_amount: calc.igst_amount,
      total_amount: calc.total_amount,
      net_payable: calc.net_payable,
    }

    try {
      if (isEdit) {
        await api.put(`/settlements/${id}`, payload)
        toast.success(calc.rebate_amount > 0 ? 'Settlement bill & debit note updated successfully' : 'Settlement bill updated successfully')
      } else {
        await api.post('/settlements', payload)
        toast.success(calc.rebate_amount > 0 ? 'Settlement bill & debit note created and posted to ledger' : 'Settlement bill created successfully')
      }
      navigate('/panel/settlements')
    } catch (err) {
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors)
        toast.error('Please check required fields')
      } else {
        toast.error(apiErrorMessage(err, 'Failed to save settlement bill'))
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center">
        <PageSpinner label="Loading settlement calculation workspace..." />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/panel/settlements"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2544B] text-white hover:bg-[#D94137] transition-colors shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#F2544B]">
              {isEdit ? `Edit Settlement Bill #${formData.settlement_number}` : 'New Settlement Bill'}
            </h1>
            <p className="text-xs font-semibold text-slate-500">
              Automated Oil Valuation, Bran Value, Quality Tests & Debit Note Reversal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="flex items-center gap-2 rounded-xl bg-[#F2544B] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#96670e] transition-colors"
          >
            <Eye className="w-4 h-4 text-white" />
            Live Document Preview
          </button>

          {isEdit && (
            <button
              type="button"
              onClick={() => openPdf(`/settlements/${id}/pdf`, `${formData.settlement_number}.pdf`)}
              className="flex items-center gap-2 rounded-xl bg-[#F2544B] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#D94137] transition-colors"
            >
              <Printer className="w-4 h-4 text-white" />
              Print PDF
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* ========================================================================= */}
        {/* MODE SELECTOR TABS: SINGLE PRODUCT vs MULTIPLE PRODUCTS                   */}
        {/* ========================================================================= */}
        <div className="flex items-center gap-2 rounded-2xl bg-slate-100 p-1.5 border border-slate-200">
          <button
            type="button"
            onClick={() => setFormData((prev) => ({ ...prev, settlement_type: 'single' }))}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-black tracking-wide transition-all ${
              formData.settlement_type === 'single'
                ? 'bg-[#F2544B] text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Receipt className={`w-4 h-4 ${formData.settlement_type === 'single' ? 'text-[#d69e2e]' : 'text-slate-400'}`} />
            <span>Single Product Settlement</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              formData.settlement_type === 'single' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
            }`}>Standard</span>
          </button>

          <button
            type="button"
            onClick={() => setFormData((prev) => ({ ...prev, settlement_type: 'multiple' }))}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-black tracking-wide transition-all ${
              formData.settlement_type === 'multiple'
                ? 'bg-[#F2544B] text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Scale className={`w-4 h-4 ${formData.settlement_type === 'multiple' ? 'text-[#d69e2e]' : 'text-slate-400'}`} />
            <span>Multiple Products Settlement</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              formData.settlement_type === 'multiple' ? 'bg-[#d69e2e] text-[#F2544B]' : 'bg-rose-100 text-rose-800'
            }`}>
              {items.length} Products
            </span>
          </button>
        </div>
        
        {/* ========================================================================= */}
        {/* SECTION 1: VENDOR, BRANCH & CONSIGNMENT REFERENCE                         */}
        {/* ========================================================================= */}
        <div className="rounded-2xl bg-white p-6 shadow-sm space-y-5">
          {/* Section Header Bar */}
          <div className="flex items-center justify-between bg-[#F2544B] text-white px-4 py-3 rounded-xl">
            <div className="flex items-center gap-2.5 font-black text-xs uppercase tracking-wider">
              <Receipt className="w-4 h-4 text-[#d69e2e]" />
              Consignment & Vendor Reference
            </div>
            {invoicesList.length > 0 && (
              <span className="text-[11px] font-bold bg-[#F2544B] text-white px-2.5 py-0.5 rounded-md">
                {invoicesList.length} Invoices Available
              </span>
            )}
          </div>

          <div>
            <Autocomplete
              label="Vendor / Supplier"
              required
              items={vendorsList}
              value={formData.vendor_id}
              onChange={(val) => setFormData((prev) => ({ ...prev, vendor_id: val }))}
              onSelect={handleVendorSelect}
              displayKey="vendor_name"
              secondaryKey="vendor_code"
              extraInfoKey="gstin"
              placeholder="Type to search vendor by name, code or GSTIN..."
              error={errors.vendor_id ? errors.vendor_id[0] : ''}
            />
          </div>


          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">
                Settlement Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.settlement_date}
                onChange={(e) => setFormData((prev) => ({ ...prev, settlement_date: e.target.value }))}
                className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">Lot Number</label>
              <input
                type="text"
                value={formData.lot_number}
                onChange={(e) => setFormData((prev) => ({ ...prev, lot_number: e.target.value }))}
                placeholder="e.g. RB-G2/080803/26-27"
                className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">PO Number</label>
              <input
                type="text"
                value={formData.po_number}
                onChange={(e) => setFormData((prev) => ({ ...prev, po_number: e.target.value }))}
                placeholder="e.g. PO-8921"
                className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">Vehicle Number</label>
              <input
                type="text"
                value={formData.vehicle_number}
                onChange={(e) => setFormData((prev) => ({ ...prev, vehicle_number: e.target.value.toUpperCase() }))}
                placeholder="e.g. TN28AH3345"
                className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">Vendor Bill Number & Date</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.bill_number}
                  onChange={(e) => setFormData((prev) => ({ ...prev, bill_number: e.target.value }))}
                  placeholder="Bill No (e.g. 68)"
                  className="w-1/2 rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
                />
                <input
                  type="date"
                  value={formData.bill_date}
                  onChange={(e) => setFormData((prev) => ({ ...prev, bill_date: e.target.value }))}
                  className="w-1/2 rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
                />
              </div>
            </div>

            {formData.settlement_type === 'single' ? (
              <div>
                <Autocomplete
                  label="Agro Product"
                  items={productsList}
                  value={formData.product_id}
                  onChange={(val) => setFormData((prev) => ({ ...prev, product_id: val }))}
                  onSelect={handleProductSelect}
                  displayKey="product_name"
                  secondaryKey="product_code"
                  placeholder="Select Agro Product (e.g. BOILED BRAN)"
                />
              </div>
            ) : (
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                <div>
                  <span className="text-xs font-black text-rose-900 uppercase block">Multiple Products Mode Active</span>
                  <span className="text-[11px] text-rose-700">Add each product with individual weights, rates & QC below</span>
                </div>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="px-3 py-1.5 rounded-lg bg-[#F2544B] text-white text-xs font-bold hover:bg-[#D94137] transition-all"
                >
                  + Add Product Row
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MULTIPLE PRODUCTS DYNAMIC TABLE (ONLY IN MULTIPLE MODE)                   */}
        {/* ========================================================================= */}
        {formData.settlement_type === 'multiple' && (
          <div className="rounded-2xl bg-white p-6 shadow-sm space-y-4">
            <div className="bg-[#F2544B] text-white px-4 py-3 rounded-xl flex items-center justify-between font-black text-xs uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#d69e2e]" />
                Products Settlement Particulars ({items.length} Items)
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="flex items-center gap-1.5 bg-[#d69e2e] text-[#F2544B] px-3 py-1 rounded-lg text-xs font-black hover:bg-rose-400 transition-colors"
              >
                + Add Another Product
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead>
                  <tr className="bg-slate-100 text-[11px] font-black uppercase text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3 min-w-[180px]">Product <span className="text-red-500">*</span></th>
                    <th className="py-2.5 px-3 min-w-[120px]">Lot No</th>
                    <th className="py-2.5 px-3 min-w-[100px]">Net Wt (MT) <span className="text-red-500">*</span></th>
                    <th className="py-2.5 px-3 min-w-[80px]">Jute (MT)</th>
                    <th className="py-2.5 px-3 min-w-[80px]">PP (MT)</th>
                    <th className="py-2.5 px-3 min-w-[90px]">Oil % <span className="text-red-500">*</span></th>
                    <th className="py-2.5 px-3 min-w-[70px]">FFA</th>
                    <th className="py-2.5 px-3 min-w-[70px]">Mois</th>
                    <th className="py-2.5 px-3 min-w-[110px]">Final Rate (₹) <span className="text-red-500">*</span></th>
                    <th className="py-2.5 px-3 min-w-[90px]">Bag Amt (₹)</th>
                    <th className="py-2.5 px-3 text-right min-w-[120px]">Bran Val (₹)</th>
                    <th className="py-2.5 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it, idx) => {
                    const iNet = parseFloat(it.net_weight_mt) || 0
                    const iJute = parseFloat(it.jute_bag) || 0
                    const iPp = parseFloat(it.pp_bag) || 0
                    const iFinalMt = it.final_weight_mt !== '' && it.final_weight_mt !== undefined && parseFloat(it.final_weight_mt) > 0
                      ? parseFloat(it.final_weight_mt)
                      : Math.max(0, iNet - (iJute + iPp))
                    const iOil = parseFloat(it.oil_content) || 0
                    const iRate = parseFloat(it.final_unit_rate) || 0
                    const iBranVal = Number((iFinalMt * iRate * iOil).toFixed(2))

                    return (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3 font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-2">
                          <select
                            value={it.product_id}
                            onChange={(e) => handleItemChange(idx, 'product_id', e.target.value)}
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#F2544B]"
                          >
                            <option value="">Select Product</option>
                            {productsList.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.product_name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={it.lot_number}
                            onChange={(e) => handleItemChange(idx, 'lot_number', e.target.value)}
                            placeholder="Lot #"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.001"
                            value={it.net_weight_mt}
                            onChange={(e) => handleItemChange(idx, 'net_weight_mt', e.target.value)}
                            placeholder="0.000"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.001"
                            value={it.jute_bag}
                            onChange={(e) => handleItemChange(idx, 'jute_bag', e.target.value)}
                            placeholder="0.000"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.001"
                            value={it.pp_bag}
                            onChange={(e) => handleItemChange(idx, 'pp_bag', e.target.value)}
                            placeholder="0.000"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.01"
                            value={it.oil_content}
                            onChange={(e) => handleItemChange(idx, 'oil_content', e.target.value)}
                            placeholder="11.50"
                            className="w-full rounded-lg bg-rose-50 border border-rose-200 px-2 py-1.5 text-xs font-bold text-rose-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={it.ffa}
                            onChange={(e) => handleItemChange(idx, 'ffa', e.target.value)}
                            placeholder="PASS"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={it.moisture}
                            onChange={(e) => handleItemChange(idx, 'moisture', e.target.value)}
                            placeholder="PASS"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.01"
                            value={it.final_unit_rate}
                            onChange={(e) => handleItemChange(idx, 'final_unit_rate', e.target.value)}
                            placeholder="183.00"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.01"
                            value={it.bag_amount}
                            onChange={(e) => handleItemChange(idx, 'bag_amount', e.target.value)}
                            placeholder="0.00"
                            className="w-full rounded-lg bg-[#f4f6f9] border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-[#F2544B]">
                          ₹{iBranVal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                            title="Remove product"
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100/80 font-black text-xs border-t-2 border-[#F2544B] text-slate-900">
                    <td colSpan={3} className="py-3 px-3 text-right uppercase text-[#F2544B]">
                      Multiple Products Sub Total
                    </td>
                    <td className="py-3 px-2 font-mono text-[#F2544B]">
                      {Number(calc.final_weight_mt).toFixed(3)} MT
                    </td>
                    <td colSpan={5}></td>
                    <td className="py-3 px-2"></td>
                    <td className="py-3 px-2 font-mono">
                      ₹{Number(calc.bag_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[#F2544B] text-sm font-black">
                      ₹{Number(calc.bran_value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 2: WEIGHT BREAKDOWN & QC TESTS (ONLY IN SINGLE PRODUCT MODE)      */}
        {/* ========================================================================= */}
        {formData.settlement_type === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Weight Card - Solid Emerald Theme */}
          <div className="rounded-2xl bg-white p-6 shadow-sm space-y-4">
            <div className="bg-emerald-700 text-white px-4 py-3 rounded-xl flex items-center justify-between font-black text-xs uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-200" />
                Weight Particulars (MT & KG)
              </span>
              <span className="text-[11px] font-bold bg-emerald-900/60 px-2.5 py-0.5 rounded-md">
                1 MT = 1,000 KG
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">
                  Net Weight (MT) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.001"
                  required
                  value={formData.net_weight_mt ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, net_weight_mt: e.target.value }))}
                  placeholder="e.g. 35.500"
                  className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-sm font-black text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">Jute Bag (MT)</label>
                <input
                  type="number"
                  step="0.001"
                  value={formData.jute_bag ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, jute_bag: e.target.value }))}
                  placeholder="0.000"
                  className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">PP Bag (MT)</label>
                <input
                  type="number"
                  step="0.001"
                  value={formData.pp_bag ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, pp_bag: e.target.value }))}
                  placeholder="0.000"
                  className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Calculated & Editable Final Weight Solid Container */}
            <div className="rounded-xl bg-emerald-600 p-4 text-white shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 block">Final Weight (MT)</span>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="number"
                      step="0.001"
                      value={formData.final_weight_mt !== '' && formData.final_weight_mt !== undefined ? formData.final_weight_mt : (calc.final_weight_mt > 0 ? Number(calc.final_weight_mt).toFixed(3) : '')}
                      onChange={(e) => setFormData((prev) => ({ ...prev, final_weight_mt: e.target.value }))}
                      placeholder="0.000"
                      className="w-32 rounded-lg bg-white px-2.5 py-1 text-base font-black font-mono text-emerald-950 focus:outline-none focus:ring-2 focus:ring-rose-300"
                      title="Directly editable Final Weight MT"
                    />
                    <span className="text-xs font-bold text-emerald-100">MT</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 block">Final Weight (KG)</span>
                  <span className="text-2xl font-black font-mono">
                    {Number(calc.final_weight_kg).toLocaleString('en-IN', { maximumFractionDigits: 2 })} KG
                  </span>
                </div>
              </div>
              <span className="text-[10px] text-emerald-100/90 font-medium block">
                Auto-calculated from Net Wt - Bags (or directly override above)
              </span>
            </div>
          </div>

          {/* QC Test Parameters - Solid Royal Navy Theme */}
          <div className="rounded-2xl bg-white p-6 shadow-sm space-y-4">
            <div className="bg-[#F2544B] text-white px-4 py-3 rounded-xl flex items-center justify-between font-black text-xs uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#d69e2e]" />
                Quality Control (QC) Test Parameters
              </span>
              <span className="text-[11px] font-bold bg-[#D94137] px-2.5 py-0.5 rounded-md text-[#d69e2e]">
                Lab Specification
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Oil Content Primary Driver */}
              <div className="col-span-2 rounded-xl bg-[#fef3c7] p-3">
                <label className="block text-xs font-black text-[#78350f] uppercase mb-1">
                  Oil Content (%) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  required
                  value={formData.oil_content ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, oil_content: e.target.value }))}
                  className="w-full rounded-lg bg-white px-3 py-2 text-base font-black text-[#78350f] focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
                  placeholder="e.g. 25.52 or 13.10"
                />
                <span className="text-[10px] font-bold text-[#F2544B] mt-1 block">Crucial: Multiplied with Weight for Oil Qty</span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">FFA (%)</label>
                <input
                  type="text"
                  value={formData.ffa ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, ffa: e.target.value }))}
                  placeholder="PASS or 2.92"
                  className="w-full rounded-xl bg-[#f4f6f9] px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Sand / Silica (SS)</label>
                <input
                  type="text"
                  value={formData.ss ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, ss: e.target.value }))}
                  placeholder="PASS or 11.77"
                  className="w-full rounded-xl bg-[#f4f6f9] px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Fibre (%)</label>
                <input
                  type="text"
                  value={formData.fibre ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, fibre: e.target.value }))}
                  placeholder="PASS or 32.79"
                  className="w-full rounded-xl bg-[#f4f6f9] px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Moisture (%)</label>
                <input
                  type="text"
                  value={formData.moisture ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, moisture: e.target.value }))}
                  placeholder="PASS or 6.32"
                  className="w-full rounded-xl bg-[#f4f6f9] px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
                />
              </div>

            </div>
          </div>
        </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 3: EXACT SETTLEMENT CALCULATION: FINAL WEIGHT × FINAL RATE × OIL CONTENT */}
        {/* ========================================================================= */}
        <div className="rounded-2xl bg-[#F2544B] p-6 text-white shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#d69e2e] font-black flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-[#d69e2e]" />
                {formData.settlement_type === 'multiple' 
                  ? 'Consolidated Products Valuation & Accounting Summary'
                  : 'Live Settlement Calculation (Final Weight × Final Rate × Oil Content)'}
              </span>
              <p className="text-xs text-slate-300 mt-0.5">
                {formData.settlement_type === 'multiple'
                  ? 'Aggregated from all product rows above + Taxes + Deductions = Net Payable'
                  : 'Formula: Final Weight (MT) × Final Rate (₹) × Oil Content (%) = Bran Value / Total Value'}
              </p>
            </div>

            {formData.settlement_type === 'single' && (
            <div className="flex flex-wrap items-center gap-3">
              {/* Cont. Rate */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Cont. Unit Rate (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.contract_unit_rate ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, contract_unit_rate: e.target.value }))}
                  onBlur={(e) => setFormData((prev) => ({ ...prev, contract_unit_rate: e.target.value }))}
                  className="w-32 rounded-xl bg-white px-3 py-1.5 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-400/80"
                  placeholder="e.g. 1880.00"
                />
              </div>

              {/* Final Rate */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#d69e2e] mb-1">
                  Final Unit Rate (₹) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required={formData.settlement_type === 'single'}
                  value={formData.final_unit_rate ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, final_unit_rate: e.target.value }))}
                  onBlur={(e) => setFormData((prev) => ({ ...prev, final_unit_rate: e.target.value }))}
                  className="w-32 rounded-xl bg-white px-3 py-1.5 text-sm font-black text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#d69e2e]"
                  placeholder="e.g. 1830.00"
                />
              </div>
            </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-center">
            <div className="rounded-xl bg-[#D94137] p-3.5 shadow-sm">
              <span className="text-[10.5px] uppercase tracking-wider text-slate-400 font-bold block">
                1. Final Weight (MT)
              </span>
              <span className="text-xl font-black text-white mt-1 block font-mono">
                {Number(calc.final_weight_mt).toFixed(3)} MT
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">({Number(calc.final_weight_kg).toLocaleString('en-IN', { maximumFractionDigits: 2 })} KG)</span>
            </div>

            <div className="rounded-xl bg-[#D94137] p-3.5 shadow-sm">
              <span className="text-[10.5px] uppercase tracking-wider text-[#d69e2e] font-bold block">
                2. Final Unit Rate (₹)
              </span>
              <span className="text-xl font-black text-[#d69e2e] mt-1 block font-mono">
                ₹{Number(formData.final_unit_rate || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-[10px] text-rose-200/80 font-semibold">(Unit Rate)</span>
            </div>

            <div className="rounded-xl bg-[#D94137] p-3.5 shadow-sm">
              <span className="text-[10.5px] uppercase tracking-wider text-sky-300 font-bold block">
                3. Oil Content (%)
              </span>
              <span className="text-xl font-black text-sky-300 mt-1 block font-mono">
                {Number(formData.oil_content || 0).toFixed(2)} %
              </span>
              <span className="text-[10px] text-sky-200/80 font-semibold">({Number(calc.oil_quantity_kg).toLocaleString('en-IN', { maximumFractionDigits: 3 })} KG Oil)</span>
            </div>

            <div className="rounded-xl bg-emerald-600 p-3.5 shadow-md flex flex-col justify-center">
              <span className="text-[10.5px] uppercase tracking-wider text-emerald-100 font-black block">
                Bran Value (₹)
              </span>
              <span className="text-xl font-black text-white mt-1 block font-mono">
                ₹{Number(calc.bran_value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-[9.5px] text-emerald-100 font-bold mt-0.5">
                {Number(calc.final_weight_mt).toFixed(3)} × {Number(formData.final_unit_rate || 0).toFixed(2)} × {Number(formData.oil_content || 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 4: ORIGINAL INVOICE vs SETTLEMENT (AUTO DEBIT NOTE GENERATION)    */}
        {/* ========================================================================= */}
        <div className="rounded-2xl bg-white p-6 shadow-sm space-y-5">
          <div className="bg-[#F2544B] text-white px-4 py-3 rounded-xl flex items-center justify-between font-black text-xs uppercase tracking-wider">
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-white" />
              Original Purchase Invoice vs Settlement (Debit Note Auto-Generation)
            </span>
            <span className="text-[11px] font-bold bg-[#96670e] px-2.5 py-0.5 rounded-md">
              Rebate & Tax Reversal
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">
                Original Invoice Taxable Value (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.original_invoice_value ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, original_invoice_value: e.target.value }))}
                placeholder="0.00"
                className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-black text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">
                Manual Adjustment (+/- ₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.manual_adjustment ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, manual_adjustment: e.target.value }))}
                placeholder="0.00"
                className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">Adjustment Reason</label>
              <input
                type="text"
                value={formData.manual_adjustment_reason ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, manual_adjustment_reason: e.target.value }))}
                placeholder="Audit explanation for adjustment"
                className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              />
            </div>
          </div>

          {/* Rebate / Note Live Container (Debit or Credit Note) — hidden when Original Invoice Taxable Value is empty */}
          {parseFloat(formData.original_invoice_value) > 0 ? (
          calc.rebate_amount > 0 ? (
            calc.note_type === 'credit' ? (
              <div className="rounded-xl bg-[#065f46] p-5 text-white shadow-md space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                    <div>
                      <h3 className="text-sm font-black text-white uppercase">
                        Credit Note Value Detected: ₹{Number(calc.rebate_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </h3>
                      <p className="text-xs text-emerald-100">
                        Settlement Value (₹{Number(calc.bran_value).toLocaleString('en-IN')}) exceeds Original Bill Value (₹{Number(formData.original_invoice_value || 0).toLocaleString('en-IN')}).
                        A <strong>Credit Note</strong> will be automatically generated and credited to the Vendor Ledger.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#047857] px-3 py-1 text-xs font-black text-white shadow-sm border border-emerald-400/30">
                    Credit Note Auto-Calculated
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center bg-white/10 p-3.5 rounded-xl">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-200 uppercase block">Credit Taxable</span>
                    <span className="text-base font-black text-white">₹{Number(calc.debit_note.taxable_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                  {!formData.is_interstate ? (
                    <>
                      <div>
                        <span className="text-[10px] font-bold text-emerald-200 uppercase block">CGST 2.5%</span>
                        <span className="text-base font-black text-white">₹{Number(calc.debit_note.cgst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-emerald-200 uppercase block">SGST 2.5%</span>
                        <span className="text-base font-black text-white">₹{Number(calc.debit_note.sgst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </>
                  ) : (
                    <div>
                      <span className="text-[10px] font-bold text-emerald-200 uppercase block">IGST 5.0%</span>
                      <span className="text-base font-black text-white">₹{Number(calc.debit_note.igst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  <div className="bg-[#047857] rounded-lg p-1.5 shadow-sm">
                    <span className="text-[10px] font-black text-emerald-100 uppercase block">Total Credit Note</span>
                    <span className="text-base font-black text-white">
                      ₹{Number(calc.debit_note.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#78350f] p-5 text-white shadow-md space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="w-5 h-5 text-[#f59e0b] shrink-0" />
                    <div>
                      <h3 className="text-sm font-black text-white uppercase">
                        Rebate / Debit Note Detected: ₹{Number(calc.rebate_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </h3>
                      <p className="text-xs text-rose-200">
                        Original Invoice (₹{Number(formData.original_invoice_value || 0).toLocaleString('en-IN')}) exceeds Settlement Value (₹{Number(calc.bran_value).toLocaleString('en-IN')}).
                        A <strong>Debit Note</strong> will be automatically generated and debited to the Vendor Ledger.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#F2544B] px-3 py-1 text-xs font-black text-white shadow-sm border border-rose-400/30">
                    Debit Note Auto-Calculated
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center bg-white/10 p-3.5 rounded-xl">
                  <div>
                    <span className="text-[10px] font-bold text-rose-200 uppercase block">Rebate Taxable</span>
                    <span className="text-base font-black text-white">₹{Number(calc.debit_note.taxable_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                  {!formData.is_interstate ? (
                    <>
                      <div>
                        <span className="text-[10px] font-bold text-rose-200 uppercase block">CGST 2.5%</span>
                        <span className="text-base font-black text-white">₹{Number(calc.debit_note.cgst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-rose-200 uppercase block">SGST 2.5%</span>
                        <span className="text-base font-black text-white">₹{Number(calc.debit_note.sgst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </>
                  ) : (
                    <div>
                      <span className="text-[10px] font-bold text-rose-200 uppercase block">IGST 5.0%</span>
                      <span className="text-base font-black text-white">₹{Number(calc.debit_note.igst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  <div className="bg-[#F2544B] rounded-lg p-1.5 shadow-sm">
                    <span className="text-[10px] font-black text-rose-100 uppercase block">Total Debit Note</span>
                    <span className="text-base font-black text-white">
                      ₹{Number(calc.debit_note.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="rounded-xl bg-[#f4f6f9] p-3.5 text-xs font-bold text-slate-600 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Settlement value matches or is equal to bill value. No debit / credit note adjustment needed.
            </div>
          )
          ) : null}
        </div>

        {/* ========================================================================= */}
        {/* SECTION 5: CHARGES, GST TAXES & GRAND NET PAYABLE                         */}
        {/* ========================================================================= */}
        <div className="rounded-2xl bg-white p-6 shadow-sm space-y-5">
          <div className="bg-[#F2544B] text-white px-4 py-3 rounded-xl flex items-center justify-between font-black text-xs uppercase tracking-wider">
            <span className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#d69e2e]" />
              Charges, GST Taxes & Net Payable Summary
            </span>
            <span className="text-[11px] font-bold bg-[#D94137] px-2.5 py-0.5 rounded-md text-[#d69e2e]">
              Final Accounting
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-emerald-800 uppercase mb-1.5">Bag Amount (+)</label>
              <input
                type="number"
                step="0.01"
                value={formData.bag_amount ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, bag_amount: e.target.value }))}
                placeholder="0.00"
                className="w-full rounded-xl bg-emerald-50/80 border border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-800 placeholder-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-emerald-800 uppercase mb-1.5">Loading Charges (+)</label>
              <input
                type="number"
                step="0.01"
                value={formData.loading_charges ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, loading_charges: e.target.value }))}
                placeholder="0.00"
                className="w-full rounded-xl bg-emerald-50/80 border border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-800 placeholder-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-red-800 uppercase mb-1.5">Unloading Charges (-)</label>
              <input
                type="number"
                step="0.01"
                value={formData.unloading_charges ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, unloading_charges: e.target.value }))}
                placeholder="0.00"
                className="w-full rounded-xl bg-red-50/80 border border-red-300 px-3.5 py-2 text-xs font-bold text-red-700 placeholder-red-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 shadow-xs transition-all"
              />
            </div>

            {/* Percentage-based TDS Deduction */}
            <div className="rounded-xl bg-[#fff7ed] p-2.5 border border-rose-200 shadow-xs">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-black text-[#9a3412] uppercase">
                  TDS Deduction (%)
                </label>
                {calc.tds_amount > 0 && (
                  <span className="text-[10.5px] font-black text-red-600">
                    -₹{Number(calc.tds_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={formData.tds_rate ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, tds_rate: e.target.value }))}
                  placeholder="e.g. 0.10"
                  className="w-full rounded-lg bg-white px-2.5 py-1.5 text-xs font-black text-[#9a3412] focus:outline-none focus:ring-2 focus:ring-rose-500 border border-rose-300"
                />
                <span className="text-xs font-black text-[#9a3412]">%</span>
              </div>
              <div className="flex gap-1 mt-1.5">
                {['0.10', '1.00', '2.00', '0.00'].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, tds_rate: rate === '0.00' ? '' : rate }))}
                    className={`text-[9.5px] px-1.5 py-0.5 rounded font-bold transition-colors ${
                      formData.tds_rate === rate || (rate === '0.00' && !formData.tds_rate)
                        ? 'bg-[#9a3412] text-white'
                        : 'bg-rose-100 text-[#9a3412] hover:bg-rose-200'
                    }`}
                  >
                    {rate === '0.10' ? '0.1% (194Q)' : rate === '0.00' ? 'None' : `${rate}%`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-red-800 uppercase mb-1.5">Advance Paid (-)</label>
              <input
                type="number"
                step="0.01"
                value={formData.advance_paid ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, advance_paid: e.target.value }))}
                placeholder="0.00"
                className="w-full rounded-xl bg-red-50/80 border border-red-300 px-3.5 py-2 text-xs font-bold text-red-700 placeholder-red-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 shadow-xs transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-red-800 uppercase mb-1.5">Lorry Freight (-)</label>
              <input
                type="number"
                step="0.01"
                value={formData.lorry_freight ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, lorry_freight: e.target.value }))}
                placeholder="0.00"
                className="w-full rounded-xl bg-red-50/80 border border-red-300 px-3.5 py-2 text-xs font-bold text-red-700 placeholder-red-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500 shadow-xs transition-all"
              />
            </div>
            <div>
              {(() => {
                const otherVal = parseFloat(formData.other_charges) || 0
                const otherStyle = otherVal > 0 
                  ? { label: 'text-emerald-800', input: 'bg-emerald-50/80 border-emerald-300 text-emerald-800 focus:ring-emerald-500 placeholder-emerald-400' }
                  : otherVal < 0 
                    ? { label: 'text-red-800', input: 'bg-red-50/80 border-red-300 text-red-700 focus:ring-red-500 placeholder-red-400' }
                    : { label: 'text-rose-800', input: 'bg-rose-50/80 border-rose-300 text-rose-900 focus:ring-rose-500 placeholder-rose-400' }
                return (
                  <>
                    <label className={`block text-xs font-bold uppercase mb-1.5 ${otherStyle.label}`}>Other Adjustments (+/-)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.other_charges ?? ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, other_charges: e.target.value }))}
                      placeholder="0.00"
                      className={`w-full rounded-xl border px-3.5 py-2 text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 shadow-xs transition-all ${otherStyle.input}`}
                    />
                  </>
                )
              })()}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">Interstate IGST</label>
              <label className="flex items-center gap-2 rounded-xl bg-[#f4f6f9] border border-slate-300 px-3.5 py-2 cursor-pointer mt-0.5">
                <input
                  type="checkbox"
                  checked={formData.is_interstate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, is_interstate: e.target.checked }))}
                  className="rounded text-[#F2544B] focus:ring-0"
                />
                <span className="text-xs font-black text-slate-800">IGST Interstate Sale</span>
              </label>
            </div>
          </div>

          {/* Grand Net Payable Display (Solid Emerald) */}
          <div className="rounded-2xl bg-emerald-700 p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div>
              <span className="text-xs uppercase tracking-widest text-emerald-200 font-bold">
                Settlement Net Payable Breakdown
              </span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-100 mt-1 font-semibold">
                <span>Taxable Base: <strong>₹{Number(calc.subtotal_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
                {!formData.is_interstate ? (
                  <>
                    <span>CGST 2.5%: <strong>₹{Number(calc.cgst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
                    <span>SGST 2.5%: <strong>₹{Number(calc.sgst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
                  </>
                ) : (
                  <span>IGST 5.0%: <strong>₹{Number(calc.igst_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
                )}
                <span>Deductions: <strong>₹{Number(formData.tds + formData.advance_paid + formData.lorry_freight).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] font-black text-emerald-200 uppercase tracking-wider block">FINAL NET PAYABLE</span>
              <span className="text-3xl sm:text-4xl font-black text-white font-mono">
                ₹{Number(calc.net_payable).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase mb-1.5">Remarks / Settlement Notes</label>
            <textarea
              rows={2}
              value={formData.remarks}
              onChange={(e) => setFormData((prev) => ({ ...prev, remarks: e.target.value }))}
              className="w-full rounded-xl bg-[#f4f6f9] px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F2544B]"
              placeholder="Any quality test remarks or settlement notes..."
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <button
            type="button"
            onClick={() => navigate('/panel/settlements')}
            className="rounded-xl bg-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-300 transition-colors shadow-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="flex items-center gap-1.5 rounded-xl bg-[#F2544B] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#96670e] transition-colors"
          >
            <Eye className="w-4 h-4 text-white" />
            Preview Document
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-[#F2544B] px-6 py-2.5 text-xs font-black text-white shadow-md hover:bg-[#D94137] disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Processing Settlement...' : isEdit ? 'Update Settlement Bill' : 'Save Settlement Bill & Post Accounting'}
          </button>
        </div>
      </form>

      {/* Live Exact Document Preview Modal */}
      <SettlementBillModal
        settlement={previewSettlement}
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
      />
    </div>
  )
}
