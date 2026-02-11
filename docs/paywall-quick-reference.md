# Paywall Quick Reference

## 🎯 TL;DR

**Your paywall is already working!** It's connected to RevenueCat and ready to accept payments.

---

## 🔑 Key Information

### Entitlement Name
```typescript
"Reminders Pro"
```
This is what unlocks premium features in your app.

### Check Premium Status
```typescript
import { useSubscriptionContext } from '@/components/SubscriptionProvider';

const { isPremium, isLoading } = useSubscriptionContext();

if (isPremium) {
  // Show premium feature
} else {
  // Show paywall or lock feature
}
```

### Show Paywall
```typescript
const [showPaywall, setShowPaywall] = useState(false);

// In your JSX
<Paywall
  visible={showPaywall}
  onClose={() => setShowPaywall(false)}
  onPurchaseSuccess={() => setShowPaywall(false)}
/>
```

---

## 📦 Available Packages

Your app offers 3 subscription options:

1. **Monthly** - `$rc_monthly`
2. **Yearly** - `$rc_annual`
3. **Lifetime** - `$rc_lifetime`

These are automatically fetched from RevenueCat and displayed in the paywall.

---

## 🛠️ Common Tasks

### Add a Premium Feature Gate

```typescript
import { useSubscriptionContext } from '@/components/SubscriptionProvider';

export function PremiumFeature() {
  const { isPremium } = useSubscriptionContext();
  const [showPaywall, setShowPaywall] = useState(false);

  if (!isPremium) {
    return (
      <>
        <TouchableOpacity onPress={() => setShowPaywall(true)}>
          <Text>🔒 Unlock Premium</Text>
        </TouchableOpacity>
        <Paywall
          visible={showPaywall}
          onClose={() => setShowPaywall(false)}
          onPurchaseSuccess={() => setShowPaywall(false)}
        />
      </>
    );
  }

  return (
    <View>
      <Text>✨ Premium Feature Content</Text>
    </View>
  );
}
```

### Manually Refresh Subscription Status

```typescript
const { refresh } = useSubscriptionContext();

// After a purchase or when user returns to app
await refresh();
```

### Get Customer Info

```typescript
const { customerInfo } = useSubscriptionContext();

if (customerInfo) {
  console.log('User ID:', customerInfo.originalAppUserId);
  console.log('Active entitlements:', customerInfo.entitlements.active);
}
```

### Programmatically Purchase

```typescript
const { purchase, packages } = useSubscriptionContext();

// Select a package (e.g., monthly)
const monthlyPackage = packages.find(p => p.packageType === 'MONTHLY');

if (monthlyPackage) {
  const success = await purchase(monthlyPackage);
  if (success) {
    console.log('Purchase successful!');
  }
}
```

### Restore Purchases

```typescript
const { restore } = useSubscriptionContext();

const success = await restore();
if (success) {
  Alert.alert('Success', 'Your purchases have been restored!');
}
```

---

## 🎨 Customizing the Paywall

### Update Feature List

Edit `components/Paywall.tsx` line 91-97:

```typescript
const features = [
  { icon: 'infinite', text: 'Unlimited Reminders' },
  { icon: 'color-palette', text: 'Custom Themes & Icons' },
  { icon: 'cloud', text: 'Cloud Sync Across Devices' },
  { icon: 'notifications', text: 'Advanced Notifications' },
  { icon: 'shield-checkmark', text: 'Priority Support' },
  // Add more features here
];
```

### Change Colors

Edit the styles in `components/Paywall.tsx`:

```typescript
// Primary color (buttons, accents)
backgroundColor: '#18181b',  // Line 276, 456

// Modify to your brand color, e.g.:
backgroundColor: '#6366f1',  // Indigo
```

### Update Title & Subtitle

Edit `components/Paywall.tsx` lines 115-118:

```typescript
<Text style={styles.title}>Upgrade to Premium</Text>
<Text style={styles.subtitle}>
  Unlock all features and take your productivity to the next level
</Text>
```

---

## 🧪 Testing

### Enable Debug Premium Mode

In your app (during development):

```typescript
const { setDebugPremium } = useSubscriptionContext();

// Enable premium without purchase
setDebugPremium(true);

// Disable
setDebugPremium(false);
```

### Test Purchase Flow

1. Open app in simulator/emulator
2. Navigate to Settings
3. Tap "Upgrade to Premium"
4. Select a package
5. Complete sandbox purchase
6. Verify premium features unlock

### Check Logs

Look for these messages in console:

```
✅ RevenueCat initialized successfully
✅ Purchase successful - Premium access granted
🎁 Paywall result: PURCHASED
```

---

## 🚨 Common Issues & Fixes

### Issue: "No packages available"

**Fix**:
```bash
# 1. Check your .env file has API keys
cat .env

# 2. Restart the dev server
bun run start -- --reset-cache
```

### Issue: Premium not unlocking after purchase

**Fix**:
```typescript
// Force refresh subscription status
const { refresh } = useSubscriptionContext();
await refresh();
```

### Issue: "API key not configured" warning

**Fix**:
1. Create `.env` file if it doesn't exist
2. Copy contents from `.env.example`
3. Add your RevenueCat API keys
4. Restart dev server

---

## 📱 Where Paywall is Used

Currently, the paywall appears in these locations:

1. **Settings Screen** (`app/(tabs)/settings.tsx`)
   - "Upgrade to Premium" button (line 114)
   - "Try Premium" button (line 283)

2. **Snooze Settings** (line 70)
   - Shows paywall if user is not premium

### Add Paywall to New Screen

```typescript
import { Paywall } from '@/components/Paywall';
import { useSubscriptionContext } from '@/components/SubscriptionProvider';
import { useState } from 'react';

export default function MyScreen() {
  const { isPremium } = useSubscriptionContext();
  const [showPaywall, setShowPaywall] = useState(false);

  return (
    <>
      {/* Your screen content */}
      
      <Paywall
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        onPurchaseSuccess={() => setShowPaywall(false)}
      />
    </>
  );
}
```

---

## 🔄 Switch to Native Paywall

If you want to use RevenueCat's pre-built paywall:

### Step 1: Configure in Dashboard
1. Go to [app.revenuecat.com](https://app.revenuecat.com)
2. Open "Reminders" project
3. Navigate to "Paywalls"
4. Create and customize template

### Step 2: Update Import
In `app/(tabs)/settings.tsx`:

```typescript
// Change line 18 from:
import { Paywall } from '../../components/Paywall';

// To:
import { RevenueCatPaywall as Paywall } from '../../components/RevenueCatPaywall';
```

That's it! The component interface is the same.

---

## 📊 RevenueCat Dashboard

Access your metrics at: [app.revenuecat.com](https://app.revenuecat.com)

**Project**: Reminders (`proj5f9f274d`)

View:
- 📈 Active subscriptions
- 💰 Revenue metrics
- 🔄 Churn rate
- 🎯 Conversion rate
- 👥 Customer list

---

## 🔐 API Keys

### Current (Test Mode)
```
iOS: test_QYsNasKCRfbUeNbYbTAKZMsLScu
Android: test_QYsNasKCRfbUeNbYbTAKZMsLScu
```

### For Production
1. Get real keys from RevenueCat dashboard
2. Update `.env` file (don't commit!)
3. Redeploy app

---

## 📖 Full Documentation

For complete details, see:
- [`docs/revenuecat-paywall-integration.md`](./revenuecat-paywall-integration.md) - Complete guide
- [RevenueCat Docs](https://docs.revenuecat.com) - Official documentation
- `components/Paywall.tsx` - Paywall implementation
- `lib/revenuecat.ts` - RevenueCat SDK wrapper

---

## ✅ Checklist: I Want To...

- [ ] **Check if user is premium** → Use `isPremium` from `useSubscriptionContext()`
- [ ] **Show the paywall** → Set state to `setShowPaywall(true)`
- [ ] **Add new premium feature** → Gate with `if (!isPremium) return <LockedUI />`
- [ ] **Test without purchasing** → Use `setDebugPremium(true)`
- [ ] **Add new subscription package** → Add in RevenueCat dashboard
- [ ] **Change paywall design** → Edit `components/Paywall.tsx`
- [ ] **Switch to native paywall** → Import `RevenueCatPaywall` instead
- [ ] **View analytics** → Go to [app.revenuecat.com](https://app.revenuecat.com)
- [ ] **Test purchases** → Run in simulator with sandbox account
- [ ] **Go to production** → Replace API keys in `.env`

---

**Questions?** Check the [full integration guide](./revenuecat-paywall-integration.md) or [RevenueCat docs](https://docs.revenuecat.com).
