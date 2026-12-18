import accounting from '../assets/icons/accounting.png'
import bill from '../assets/icons/bill.png'
import businessReport from '../assets/icons/business-report.png'
import deliveryTruck from '../assets/icons/delivery-truck.png'
import farm from '../assets/icons/farm.png'
import recycleBin from '../assets/icons/recycle-bin.png'
import science from '../assets/icons/science.png'
import seo from '../assets/icons/seo.png'
import shopping from '../assets/icons/shopping.png'

// Colored image icons used in navigation. They accept the same props as the
// lucide icons they replace (className, title, etc.) so they can be swapped in.
const makeIcon = (src) =>
  function Icon({ className = 'w-5 h-5', title, ...rest }) {
    return (
      <img
        src={src}
        alt={title || ''}
        title={title}
        draggable={false}
        className={`${className} object-contain select-none`}
        {...rest}
      />
    )
  }

export const AccountingIcon = makeIcon(accounting)
export const BillIcon = makeIcon(bill)
export const BusinessReportIcon = makeIcon(businessReport)
export const DeliveryTruckIcon = makeIcon(deliveryTruck)
export const FarmIcon = makeIcon(farm)
export const RecycleBinIcon = makeIcon(recycleBin)
export const ScienceIcon = makeIcon(science)
export const SeoIcon = makeIcon(seo)
export const ShoppingIcon = makeIcon(shopping)
