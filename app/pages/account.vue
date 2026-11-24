<template>
  <UDashboardPanel id="account">
    <template #header>
      <UDashboardNavbar title="个人账号与安全">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-4xl">
        <UCard variant="subtle" :ui="{ body: 'p-5 sm:p-6' }">
          <AccountSecurityPanel login-redirect="/account" />
        </UCard>
      </div>
    </template>
  </UDashboardPanel>
</template>
